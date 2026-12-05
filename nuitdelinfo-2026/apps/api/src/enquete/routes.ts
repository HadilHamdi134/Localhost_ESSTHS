// Data Detective routes: the enquête of an exhibit, and the decisions taken on
// its scenarios (a public journal, in memory).
import { createHash, timingSafeEqual } from 'node:crypto';
import express, {
  type ErrorRequestHandler,
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import type { DecisionChoice, Enquete, EnqueteDecision, ScenarioId } from '@app/shared';
import { getExhibit } from '../data.js';
import { REASON_MAX, REASON_MIN, cleanReason, isValidReason } from './clean.js';
import { type Limiter, createLimiter } from './limiter.js';
import { buildEnquete } from './scenarios.js';
import { type DecisionStore, MemoryDecisionStore } from './store.js';

export interface EnqueteOptions {
  store?: DecisionStore;
  limiter?: Limiter;
  /**
   * Secret of `DELETE /api/enquete/decisions`. Left out, it is read from the
   * ADMIN_TOKEN environment variable; empty or unset, the route answers 404.
   */
  adminToken?: string | undefined;
  /** Clock and id generator of the default store (tests pass fixed ones). */
  now?: () => Date;
  newId?: () => string;
}

export const JOURNAL_LIMIT = 50;
const CHOICES: readonly DecisionChoice[] = ['accept', 'leave'];

const error = (res: Response, status: number, message: string): void => {
  res.status(status).json({ error: message });
};

export function registerEnqueteRoutes(app: Express, options: EnqueteOptions = {}): void {
  const store =
    options.store ??
    new MemoryDecisionStore({
      ...(options.now ? { now: options.now } : {}),
      ...(options.newId ? { newId: options.newId } : {}),
    });
  const limiter = options.limiter ?? createLimiter({ limit: 10, windowMs: 60_000 });
  // The curl screen reads the same journal (apps/api/src/curl/routes.ts).
  app.locals.enqueteStore = store;

  /** The enquête of :id, or a 404 (every exhibit without one). */
  const enqueteOf = (id: string): Enquete | null => {
    const exhibit = getExhibit(id);
    return exhibit ? buildEnquete(exhibit) : null;
  };
  const notFound = (res: Response): void => error(res, 404, 'Aucune enquête pour cette œuvre.');

  // Admin reset: empties the journal. Off (404) unless a token is configured.
  const adminToken = ('adminToken' in options ? options.adminToken : process.env.ADMIN_TOKEN) ?? '';
  const attempts = createLimiter({ limit: 10, windowMs: 60_000 });
  const digest = (text: string): Buffer => createHash('sha256').update(text).digest();
  app.delete('/api/enquete/decisions', (req, res) => {
    if (adminToken === '') return error(res, 404, 'Introuvable.');
    if (!attempts.take(req.ip ?? 'unknown')) {
      return error(res, 429, 'Trop de tentatives : réessayez dans une minute.');
    }
    const sent = /^Bearer (.+)$/.exec(req.get('authorization') ?? '')?.[1] ?? '';
    // Compared as fixed-size digests, so the length of the token never leaks.
    if (!timingSafeEqual(digest(sent), digest(adminToken))) {
      res.set('WWW-Authenticate', 'Bearer');
      return error(res, 401, 'Jeton administrateur manquant ou incorrect.');
    }
    store.reset();
    res.status(204).end();
  });

  app.get('/api/enquete/:id', (req, res) => {
    const enquete = enqueteOf(req.params.id);
    if (!enquete) return notFound(res);
    res.json(enquete);
  });

  app.get('/api/enquete/:id/decisions', (req, res) => {
    if (!enqueteOf(req.params.id)) return notFound(res);
    res.set('Cache-Control', 'no-store');
    res.json(store.list(req.params.id, JOURNAL_LIMIT));
  });

  const decide = (req: Request, res: Response): void => {
    const enquete = enqueteOf(req.params.id as string);
    if (!enquete) return notFound(res);
    if (!limiter.take(req.ip ?? 'unknown')) {
      return error(res, 429, 'Trop de décisions : réessayez dans une minute.');
    }
    const body: unknown = req.body;
    const fields =
      typeof body === 'object' && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : {};
    const scenario = enquete.scenarios.find((s) => s.id === fields.scenario);
    if (!scenario) return error(res, 400, 'Anomalie inconnue pour cette œuvre.');
    const choice = CHOICES.find((c) => c === fields.choice);
    if (!choice) return error(res, 400, 'Choix inconnu : accepter la correction ou laisser à vérifier.');
    const reason = typeof fields.reason === 'string' ? cleanReason(fields.reason) : '';
    if (!isValidReason(reason)) {
      return error(res, 400, `La raison doit faire entre ${REASON_MIN} et ${REASON_MAX} caractères.`);
    }
    const decision: EnqueteDecision = store.add({
      exhibitId: enquete.exhibit.id,
      scenario: scenario.id as ScenarioId,
      choice,
      reason,
      initial: { sentence: scenario.initial.sentence, level: scenario.initial.level },
      corrected: { sentence: scenario.corrected.sentence, level: scenario.corrected.level },
    });
    res.status(201).json(decision);
  };

  // A body that is not JSON, or too big, is a 400 / 413 in French, not a 500.
  const badBody: ErrorRequestHandler = (err: unknown, _req, res, next: NextFunction) => {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    if (status === 413) return error(res, 413, 'Requête trop grande.');
    if (status === 400) return error(res, 400, 'Requête invalide.');
    next(err);
  };

  app.post('/api/enquete/:id/decision', express.json({ limit: '4kb' }), decide, badBody);
}
