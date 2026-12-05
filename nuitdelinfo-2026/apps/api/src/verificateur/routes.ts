// The Vérificateur routes: the JSON API on /api, and the curl routes
// (POST /verifier, GET /verifier, GET /methode) in plain text, 80 columns.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import express, { type Express, type Request, type Response } from 'express';
import { z } from 'zod';
import type {
  Analysis,
  DemoExample,
  Mode,
  MethodInfo,
  RegistreEntry,
  Verdict,
} from '@app/shared';
import { defaultWebDist } from '../app.js';
import type { LogStore } from '../logger.js';
import { wrap } from '../render-text.js';
import { askAi, cachedAi, configuredModel, type AiOptions } from './ai.js';
import { DEMOS, getDemo } from './demos.js';
import { extract, fold } from './extract.js';
import { getMethodInfo } from './method.js';
import { renderMethodText, renderRegistreText, renderVerdictText } from './explain.js';
import { createClaim, MemoryClaimStore, type ClaimStore } from './registre.js';
import { evaluate } from './rules.js';
import { createRateLimiter } from './rate-limit.js';
import { HIGH_LEVEL_SENTENCE, WARNING_SENTENCE } from './wording.js';

export interface VerificateurOptions {
  /** Built frontend (contains index.html); defaults to apps/web/dist. */
  webDist?: string;
  /** Clock, injectable so tests are deterministic. */
  now?: () => Date;
  /** Requests per window; tests may lower it (default 10 per minute). */
  rateLimit?: { limit?: number; windowMs?: number };
  /** Registre; a new in-memory one is created when omitted. */
  store?: ClaimStore;
  /** Admin token for DELETE /api/registre; defaults to ADMIN_TOKEN. */
  adminToken?: string;
  /** Errors go here (/api/logs); omitted in the tests that do not need it. */
  logs?: LogStore;
  /** AI client, injectable so tests never reach the network. */
  ai?: AiOptions;
  /**
   * Public base URL printed in the text screens; defaults to PUBLIC_URL,
   * then to the request's own scheme and Host header (development only).
   */
  baseUrl?: (req: Request) => string;
}

export const MIN_CHARS = 20;
export const MAX_CHARS = 2000;

const requestSchema = z.object({
  texte: z.string().optional(),
  exemple: z.enum(['fiable', 'trompeur', 'incertain', 'futur']).optional(),
  mode: z.enum(['past', 'future']).optional(),
});

export function buildAnalysis(verdict: Verdict, at: Date): Analysis {
  return {
    ...verdict,
    id: randomUUID(),
    createdAt: at.toISOString(),
    // AI assistance is a later task: no key, no call, never in the verdict.
    ai: { state: 'off', claims: [] },
    disclaimer: `${WARNING_SENTENCE} ${HIGH_LEVEL_SENTENCE}`,
  };
}

/**
 * The mode given on curl: undefined when absent, null when it is not one of
 * passe|past|futur|future (accents accepted).
 */
function parseCurlMode(value: string): Mode | null | undefined {
  if (value.trim() === '') return undefined;
  const folded = fold(value.trim().toLowerCase());
  if (folded === 'passe' || folded === 'past') return 'past';
  if (folded === 'futur' || folded === 'future') return 'future';
  return null;
}

/**
 * The public base URL: PUBLIC_URL when it is set, the request's own scheme
 * and Host header otherwise (development only).
 */
function defaultBaseUrl(req: Request): string {
  const publicUrl = process.env.PUBLIC_URL;
  if (publicUrl) return publicUrl;
  return `${req.protocol}://${req.get('host') ?? 'localhost'}`;
}

function usageLines(base: string, width = 80): string[] {
  return [
    ...wrap('Usage :', width),
    ...wrap(`  curl --data-urlencode "texte=..." ${base}/verifier`, width),
    ...wrap('       [--data "mode=passe|past|futur|future"]', width),
    ...wrap(`Le texte fait entre ${MIN_CHARS} et ${MAX_CHARS} caractères.`, width),
  ];
}

function curlHelp(base: string, width = 80): string {
  const lines = [
    ...wrap('LE VÉRIFICATEUR · Musée des Mémoires du Futur', width),
    '='.repeat(44),
    '',
    ...wrap(
      'Collez un texte de 20 à 2000 caractères : nous donnons un niveau de ' +
        'preuve, jamais une vérité.',
      width,
    ),
    '',
    ...usageLines(base, width),
    '',
    ...wrap(
      'Deux modes : passé (niveau de preuve) et futur (plausibilité). Le mode ' +
        'se détecte, ou se choisit avec mode=.',
      width,
    ),
    ...wrap('Exemples : fiable, trompeur, incertain, futur.', width),
    ...wrap('Méthode complète : /methode', width),
    ...wrap(WARNING_SENTENCE, width),
    ...wrap(HIGH_LEVEL_SENTENCE, width),
  ];
  return `${lines.join('\n')}\n`;
}

/** The text to analyse, or null when it is missing or of the wrong length. */
function textToAnalyse(body: z.infer<typeof requestSchema>): string | null {
  const raw = body.texte?.trim() ? body.texte : getDemo(body.exemple ?? '')?.text;
  if (raw === undefined) return null;
  const text = raw.trim();
  return text.length >= MIN_CHARS && text.length <= MAX_CHARS ? text : null;
}

/**
 * Body bytes back to text: UTF-8 when they are valid UTF-8, windows-1252
 * otherwise (Git Bash on Windows, and any shell that does not speak UTF-8).
 */
export function decodeBytes(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** The bytes of one form field: `%E9` and `+` decoded, the rest as UTF-8. */
function formBytes(source: string): Uint8Array {
  const bytes: number[] = [];
  for (let index = 0; index < source.length; index += 1) {
    const char = source.charAt(index);
    const hex = source.slice(index + 1, index + 3);
    if (char === '%' && /^[0-9a-f]{2}$/i.test(hex)) {
      bytes.push(Number.parseInt(hex, 16));
      index += 2;
    } else if (char === '+') {
      bytes.push(0x20);
    } else {
      bytes.push(...Buffer.from(char, 'utf8'));
    }
  }
  return Uint8Array.from(bytes);
}

/** The fields of a curl body: plain text, or `texte` and `mode` in a form. */
export function readCurlBody(
  body: unknown,
  contentType: string,
): { text: string; rawMode: string } {
  const bytes = body instanceof Buffer ? body : Buffer.alloc(0);
  if (!contentType.includes('application/x-www-form-urlencoded')) {
    return { text: decodeBytes(bytes), rawMode: '' };
  }
  // latin1 keeps every byte in one character, so %-escapes stay ASCII.
  const raw = bytes.toString('latin1');
  // `curl -d @fichier` sends the text itself: no field name, so no `=`.
  if (!/^[A-Za-z_]{1,20}=/.test(raw) && !raw.includes('&')) {
    return { text: decodeBytes(bytes), rawMode: '' };
  }
  const fields: Record<string, string> = {};
  for (const pair of raw.split('&')) {
    if (pair === '') continue;
    const cut = pair.indexOf('=');
    const key = cut === -1 ? pair : pair.slice(0, cut);
    fields[decodeBytes(formBytes(key))] = decodeBytes(
      formBytes(cut === -1 ? '' : pair.slice(cut + 1)),
    );
  }
  return { text: fields.texte ?? '', rawMode: fields.mode ?? '' };
}

export function registerVerificateurRoutes(
  app: Express,
  options: VerificateurOptions = {},
): void {
  const now = options.now ?? (() => new Date());
  const webDist = options.webDist ?? defaultWebDist;
  const hasWeb = existsSync(resolve(webDist, 'index.html'));
  const limiter = createRateLimiter({
    limit: options.rateLimit?.limit ?? 10,
    windowMs: options.rateLimit?.windowMs ?? 60_000,
  });
  const baseUrl = options.baseUrl ?? defaultBaseUrl;
  // The registre is an extension: in memory until PgClaimStore, so /registre
  // says it is temporary. An empty token means no admin reset at all.
  const store = options.store ?? new MemoryClaimStore();
  const adminToken = options.adminToken ?? process.env.ADMIN_TOKEN ?? '';
  // The AI options carry the log: a failure is recorded for /api/logs.
  const aiOptions = (): AiOptions => ({
    ...options.ai,
    onError: (message) => {
      options.logs?.add({
        timestamp: now().toISOString(),
        route: 'POST /api/verifier (IA)',
        message,
      });
    },
  });

  /** Browsers get the app; everything else gets plain text. */
  const sendApp = (req: Request, res: Response): boolean => {
    const accept = req.get('accept') ?? '';
    if (!hasWeb || !accept.includes('text/html')) return false;
    res.sendFile('index.html', { root: webDist });
    return true;
  };

  const analyse = async (req: Request, res: Response): Promise<void> => {
    const key = req.ip ?? 'unknown';
    if (!limiter.take(key)) {
      res
        .status(429)
        .json({ error: 'Trop de vérifications : réessayez dans une minute.' });
      return;
    }
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Requête invalide : texte ou exemple.' });
      return;
    }
    const text = textToAnalyse(parsed.data);
    if (text === null) {
      res.status(400).json({
        error: `Le texte doit faire entre ${MIN_CHARS} et ${MAX_CHARS} caractères.`,
      });
      return;
    }
    const mode: Mode | undefined = parsed.data.mode;
    const verdict = evaluate(extract(text), [], mode);
    const analysis = buildAnalysis(verdict, now());
    // Separate "Assistance IA": 1 call on web, 0 for demos (cache), never on
    // curl. A failure leaves the verdict exactly as the rules computed it.
    analysis.ai =
      parsed.data.exemple === undefined
        ? await askAi(text, aiOptions())
        : cachedAi(parsed.data.exemple, aiOptions());
    // Demo examples are never stored; the registre keeps excerpts only.
    if (parsed.data.exemple === undefined) {
      store.add(
        createClaim({
          id: analysis.id,
          at: new Date(analysis.createdAt),
          text,
          verdict,
          channel: 'web',
        }),
      );
    }
    res.json(analysis);
  };

  app.post('/api/verifier', express.json({ limit: '64kb' }), analyse);

  app.get('/api/verifier/exemples', (_req, res) => {
    const examples: DemoExample[] = DEMOS.map((demo) => ({ ...demo }));
    res.json(examples);
  });

  app.get('/api/methode', (_req, res) => {
    const method: MethodInfo = getMethodInfo(configuredModel(options.ai));
    res.json(method);
  });

  app.get('/api/registre', (_req, res) => {
    const entries: RegistreEntry[] = store.list(50);
    res.json(entries);
  });

  // The admin reset, to clean the registre before the jury. No ADMIN_TOKEN
  // means the route does not exist (404), so /methode never promises it.
  app.delete('/api/registre', (req, res) => {
    if (adminToken === '') {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    if (req.get('authorization') !== `Bearer ${adminToken}`) {
      res.status(401).json({ error: 'Jeton administrateur invalide.' });
      return;
    }
    store.reset();
    res.status(204).end();
  });

  // curl-moi ça: the same verdict as the JSON route, rules only (0 AI call).
  const curlAnalyse = (req: Request, res: Response): void => {
    const send = (status: number, text: string): void => {
      res.status(status).type('text/plain; charset=utf-8').send(text);
    };
    if (!limiter.take(req.ip ?? 'unknown')) {
      send(429, `${wrap('Trop de vérifications : réessayez dans une minute.').join('\n')}\n`);
      return;
    }
    const { text, rawMode } = readCurlBody(
      req.body,
      req.get('content-type') ?? '',
    );
    const usage = `${usageLines(baseUrl(req)).join('\n')}\n`;
    const mode = parseCurlMode(rawMode);
    if (mode === null) {
      send(400, usage);
      return;
    }
    const trimmed = text.trim();
    if (trimmed.length < MIN_CHARS || trimmed.length > MAX_CHARS) {
      send(400, usage);
      return;
    }
    const verdict = evaluate(extract(trimmed), [], mode);
    store.add(
      createClaim({
        id: randomUUID(),
        at: now(),
        text: trimmed,
        verdict,
        channel: 'curl',
      }),
    );
    send(200, renderVerdictText(verdict));
  };

  // Bytes, never a decoded string: curl may send windows-1252 (Git Bash on
  // Windows), so readCurlBody decodes the fields itself.
  app.post(
    '/verifier',
    express.raw({
      type: ['application/x-www-form-urlencoded', 'text/plain'],
      limit: '64kb',
    }),
    curlAnalyse,
  );

  app.get('/verifier', (req, res) => {
    if (sendApp(req, res)) return;
    res.type('text/plain; charset=utf-8').send(curlHelp(baseUrl(req)));
  });

  app.get('/methode', (req, res) => {
    if (sendApp(req, res)) return;
    const method = getMethodInfo(configuredModel(options.ai));
    res
      .type('text/plain; charset=utf-8')
      .send(renderMethodText(method, baseUrl(req)));
  });

  app.get('/registre', (req, res) => {
    if (sendApp(req, res)) return;
    res.type('text/plain; charset=utf-8').send(renderRegistreText(store.list(50)));
  });
}
