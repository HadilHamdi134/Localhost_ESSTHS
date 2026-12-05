// The curl routes: content negotiation, base URL, colour, and the text screens.
import type { Express, NextFunction, Request, Response } from 'express';
import { getExhibit, getExhibits, getRoomSummaries, getRooms, getTour } from '../data.js';
import { ENQUETES, buildEnquete, hasEnquete } from '../enquete/scenarios.js';
import type { DecisionStore } from '../enquete/store.js';
import { JOURNAL_LIMIT } from '../enquete/routes.js';
import { type Ctx, makeCtx } from './ansi.js';
import { renderEnquete } from './enquete.js';
import {
  renderAide,
  renderExpo,
  renderNotFound,
  renderSalle,
  renderSalles,
  renderVisite,
} from './screens.js';
import { expoNav, tourPosition } from './tour.js';

const TEXT_AGENTS = /^(curl|Wget|HTTPie|xh)\//;

/** True when the client should get plain text instead of the React app. */
export function wantsText(req: Request): boolean {
  if (req.query.format === 'texte') return true;
  if (TEXT_AGENTS.test(req.get('user-agent') ?? '')) return true;
  return req.accepts(['text/plain', 'text/html']) !== 'text/html';
}

/**
 * Base URL printed in commands. In production it is PUBLIC_URL (set when the
 * routes are registered), never the Host header.
 */
export function baseUrl(req: Request): string {
  const configured: unknown = req.app.locals.publicUrl;
  if (typeof configured === 'string') return configured;
  return `${req.protocol}://${req.get('host') ?? 'localhost'}`;
}

/** Colours are on unless the URL carries ?nocolor=1. */
export function colorFrom(req: Request): boolean {
  return req.query.nocolor !== '1';
}

export function ctxFrom(req: Request): Ctx {
  return makeCtx(baseUrl(req), colorFrom(req));
}

export function sendText(res: Response, status: number, body: string): void {
  res.vary('Accept').vary('User-Agent');
  res.status(status).type('text/plain; charset=utf-8').send(body);
}

/** The first exhibit with an enquête, for the line in /aide. */
function enqueteLink(): { id: string; title: string } | undefined {
  const id = ENQUETES.keys().next().value;
  const exhibit = id === undefined ? undefined : getExhibit(id);
  return exhibit ? { id: exhibit.id, title: exhibit.title.fr } : undefined;
}

export interface CurlDeps {
  /** Validated PUBLIC_URL (production), or undefined to use the Host header. */
  publicUrl?: string | undefined;
}

export function registerCurlRoutes(app: Express, deps: CurlDeps = {}): void {
  app.locals.publicUrl = deps.publicUrl;

  /**
   * A text route: browsers (wantsText false) are handed to what comes next,
   * the SPA fallback. `render` returns the status and the text.
   */
  const textRoute =
    (render: (req: Request, ctx: Ctx) => { status: number; body: string }) =>
    (req: Request, res: Response, next: NextFunction): void => {
      if (!wantsText(req)) {
        next();
        return;
      }
      const { status, body } = render(req, ctxFrom(req));
      sendText(res, status, body);
    };

  app.get(
    '/salles',
    textRoute((_req, ctx) => ({ status: 200, body: renderSalles(ctx, getRoomSummaries()) })),
  );

  app.get(
    '/salle/:room',
    textRoute((req, ctx) => {
      const rooms = getRooms();
      const at = rooms.findIndex((r) => r.id === req.params.room);
      const room = rooms[at];
      if (!room) return { status: 404, body: renderNotFound(ctx, 'room', rooms) };
      const exhibits = getExhibits().filter((e) => e.room === room.id);
      return { status: 200, body: renderSalle(ctx, room, exhibits, rooms[at + 1]) };
    }),
  );

  app.get(
    '/expo/:id',
    textRoute((req, ctx) => {
      const exhibit = getExhibit(String(req.params.id));
      const room = getRooms().find((r) => r.id === exhibit?.room);
      if (!exhibit || !room) return { status: 404, body: renderNotFound(ctx, 'exhibit', getRooms()) };
      const body = renderExpo(
        ctx,
        exhibit,
        room,
        tourPosition(exhibit.id),
        expoNav(exhibit),
        hasEnquete(exhibit.id),
      );
      return { status: 200, body };
    }),
  );

  // Data Detective: browsers get the SPA page, curl gets the same enquête.
  app.get(
    '/expo/:id/enquete',
    textRoute((req, ctx) => {
      const exhibit = getExhibit(String(req.params.id));
      const enquete = exhibit ? buildEnquete(exhibit) : null;
      if (!exhibit || !enquete) {
        return { status: 404, body: renderNotFound(ctx, 'exhibit', getRooms()) };
      }
      // The journal is the one the decisions routes write to (empty if they
      // are not registered, as in a bare test app).
      const store = req.app.locals.enqueteStore as DecisionStore | undefined;
      const decisions = store?.list(exhibit.id, JOURNAL_LIMIT) ?? [];
      return { status: 200, body: renderEnquete(ctx, enquete, decisions) };
    }),
  );

  // The web app has no /visite or /aide page yet (checked on feat/museum-ui):
  // a browser is sent to the first tour step and to the home page. Remove the
  // redirects once those pages exist.
  app.get(
    '/visite',
    (req, res, next) => {
      if (wantsText(req)) {
        next();
        return;
      }
      res.redirect(302, `/expo/${getTour()[0]?.id ?? ''}`);
    },
    textRoute((_req, ctx) => ({
      status: 200,
      body: renderVisite(ctx, getTour(), getRooms(), getExhibits()),
    })),
  );

  app.get(
    '/aide',
    (req, res, next) => {
      if (wantsText(req)) {
        next();
        return;
      }
      res.redirect(302, '/');
    },
    textRoute((_req, ctx) => ({
      status: 200,
      body: renderAide(ctx, getRooms(), getTour(), enqueteLink()),
    })),
  );

  // Last: any other page asked by curl gets a text 404 with the commands;
  // browsers reach the SPA fallback.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || !wantsText(req)) {
      next();
      return;
    }
    sendText(res, 404, renderNotFound(ctxFrom(req), 'page', getRooms()));
  });
}
