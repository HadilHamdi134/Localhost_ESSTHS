import { mkdtempSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Content, LogEntry } from '@app/shared';
import { createApp } from './app.js';
import { makeCtx } from './curl/ansi.js';
import { renderHome } from './curl/screens.js';
import { getContent, getRooms } from './data.js';

const webDist = mkdtempSync(join(tmpdir(), 'web-dist-'));
writeFileSync(join(webDist, 'index.html'), '<!doctype html><title>app</title><div id="root"></div>');

let server: Server;
let base: string;

beforeAll(async () => {
  const app = createApp({
    webDist,
    routes: (a) => {
      a.get('/api/boom', () => {
        throw new Error('kaboom');
      });
    },
  });
  await new Promise<void>((ok) => {
    server = app.listen(0, () => ok());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>((ok) => server.close(() => ok())));

describe('content negotiation on /', () => {
  it('returns the React app to browsers (Accept: text/html)', async () => {
    const res = await fetch(`${base}/`, {
      headers: { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
    });
    expect(res.headers.get('content-type')).toMatch(/^text\/html/);
    expect(await res.text()).toContain('<div id="root">');
  });

  it('returns plain text to curl-like clients (Accept: */*)', async () => {
    const res = await fetch(`${base}/`, { headers: { Accept: '*/*' } });
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await res.text()).toBe(renderHome(makeCtx(base), getRooms()));
  });

  it('returns plain text when no Accept header is sent', async () => {
    const res = await fetch(`${base}/`, { headers: { Accept: '' } });
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('varies on Accept', async () => {
    const res = await fetch(`${base}/`);
    expect(res.headers.get('vary')).toMatch(/Accept/i);
  });
});

describe('negotiation behind a reverse proxy', () => {
  const proxyHeaders = {
    'X-Forwarded-For': '203.0.113.5',
    'X-Forwarded-Proto': 'https',
    'X-Forwarded-Host': 'example.test',
  };

  it('still returns plain text to curl', async () => {
    const res = await fetch(`${base}/`, {
      headers: { ...proxyHeaders, Accept: '*/*', 'User-Agent': 'curl/8.0' },
    });
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('still returns HTML to browsers', async () => {
    const res = await fetch(`${base}/`, {
      headers: { ...proxyHeaders, Accept: 'text/html,*/*;q=0.8' },
    });
    expect(res.headers.get('content-type')).toMatch(/^text\/html/);
  });
});

describe('SPA fallback', () => {
  it('returns the app for an unknown page a browser asks for', async () => {
    const res = await fetch(`${base}/salle/numerique`, {
      headers: { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^text\/html/);
    expect(await res.text()).toContain('<div id="root">');
  });

  it('does not return the app without an explicit text/html', async () => {
    const res = await fetch(`${base}/salle/numerique`, {
      headers: { Accept: 'application/json' },
    });
    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain('<div id="root">');
  });

  it('never sends the app to /api, even with Accept: text/html', async () => {
    const res = await fetch(`${base}/api/unknown`, {
      headers: { Accept: 'text/html' },
    });
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
  });

  it('leaves /health alone', async () => {
    const res = await fetch(`${base}/health`, { headers: { Accept: 'text/html' } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });
});

describe('API', () => {
  it('GET /health returns 200 JSON', async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('GET /api/content returns the same data as the data module', async () => {
    const body = (await (await fetch(`${base}/api/content`)).json()) as Content;
    expect(body).toEqual(getContent());
  });

  it('unknown /api routes return 404 JSON', async () => {
    const res = await fetch(`${base}/api/nope`);
    expect(res.status).toBe(404);
  });

  it('records errors in /api/logs with timestamp, route and message', async () => {
    const res = await fetch(`${base}/api/boom`);
    expect(res.status).toBe(500);
    const logs = (await (await fetch(`${base}/api/logs`)).json()) as LogEntry[];
    const entry = logs.at(-1);
    expect(entry?.message).toBe('kaboom');
    expect(entry?.route).toBe('GET /api/boom');
    expect(Number.isNaN(Date.parse(entry?.timestamp ?? ''))).toBe(false);
  });
});
