import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import express, { type Express } from 'express';
import { getContent, getRooms } from './data.js';
import { renderHome } from './curl/screens.js';
import { ctxFrom, wantsText } from './curl/routes.js';
import { LogStore, errorHandler, requestLogger } from './logger.js';

export interface AppOptions {
  /** Directory holding the built frontend (contains index.html). */
  webDist?: string;
  /** Log store; a new one is created when omitted. */
  logs?: LogStore;
  /** Hook to register extra routes before the 404 and error handlers. */
  routes?: (app: Express, logs: LogStore) => void;
}

export const defaultWebDist = resolve(import.meta.dirname, '../../web/dist');

export function createApp(options: AppOptions = {}): Express {
  const webDist = options.webDist ?? defaultWebDist;
  const logs = options.logs ?? new LogStore();
  const hasWeb = existsSync(resolve(webDist, 'index.html'));

  const app = express();
  app.disable('x-powered-by');
  // Behind a platform reverse proxy (one hop). Content negotiation only reads
  // the Accept header, which proxies forward unchanged.
  app.set('trust proxy', 1);
  app.use(requestLogger());

  // Liveness probe for the hosting platform.
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Built frontend assets (JS/CSS). "/" itself is handled below.
  if (hasWeb) app.use(express.static(webDist, { index: false }));

  // Content negotiation: browsers (Accept: text/html) get the React app,
  // curl and others get the home screen as plain text (see curl/routes.ts).
  app.get('/', (req, res) => {
    res.vary('Accept').vary('User-Agent');
    if (!wantsText(req) && hasWeb) {
      res.sendFile('index.html', { root: webDist });
      return;
    }
    res.type('text/plain; charset=utf-8').send(renderHome(ctxFrom(req), getRooms()));
  });

  app.get('/api/content', (_req, res) => {
    res.json(getContent());
  });

  app.get('/api/logs', (_req, res) => {
    res.json(logs.list());
  });

  options.routes?.(app, logs);

  // SPA fallback: an unknown page requested by a browser (Accept: text/html)
  // gets the app, so client-side routes survive a reload. Without an explicit
  // text/html (curl sends */*) or with a web build missing, nothing changes,
  // and /api routes never get the page (the JSON 404 below still answers).
  app.use((req, res, next) => {
    const accept = req.get('accept') ?? '';
    if (!hasWeb || req.method !== 'GET' || req.path.startsWith('/api') || !accept.includes('text/html')) {
      next();
      return;
    }
    res.sendFile('index.html', { root: webDist });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });
  app.use(errorHandler(logs));

  return app;
}
