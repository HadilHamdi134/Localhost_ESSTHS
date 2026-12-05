import type { NextFunction, Request, RequestHandler, Response, ErrorRequestHandler } from 'express';
import type { LogEntry } from '@app/shared';

/** In-memory ring buffer of errors. */
export class LogStore {
  private entries: LogEntry[] = [];

  constructor(private readonly max = 200) {}

  add(entry: LogEntry): void {
    this.entries.push(entry);
    if (this.entries.length > this.max) this.entries.shift();
  }

  list(): LogEntry[] {
    return [...this.entries];
  }
}

const quiet = () => process.env.NODE_ENV === 'test';

/** Logs one line per request to stdout. */
export function requestLogger(): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () => {
      if (!quiet()) {
        console.log(
          `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`,
        );
      }
    });
    next();
  };
}

/** Central error handler: records the error in memory and answers with JSON. */
export function errorHandler(store: LogStore): ErrorRequestHandler {
  return (err: unknown, req, res, next) => {
    const message = err instanceof Error ? err.message : String(err);
    store.add({
      timestamp: new Date().toISOString(),
      route: `${req.method} ${req.originalUrl}`,
      message,
    });
    if (!quiet()) console.error(`[error] ${req.method} ${req.originalUrl}: ${message}`);
    if (res.headersSent) {
      next(err);
      return;
    }
    const status = (err as { status?: unknown })?.status;
    const code = typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
    res.status(code).json({ error: code === 500 ? 'Internal Server Error' : message });
  };
}
