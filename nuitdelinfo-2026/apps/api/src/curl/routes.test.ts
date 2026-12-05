import { mkdtempSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { getRooms } from '../data.js';
import { makeCtx } from './ansi.js';
import { registerCurlRoutes } from './routes.js';
import { renderHome } from './screens.js';
import { problems } from './testkit.js';

const webDist = mkdtempSync(join(tmpdir(), 'curl-web-'));
writeFileSync(join(webDist, 'index.html'), '<!doctype html><title>app</title><div id="root"></div>');

const BROWSER = 'text/html,application/xhtml+xml,*/*;q=0.8';
const CURL = { 'User-Agent': 'curl/8.5.0', Accept: '*/*' };

let server: Server;
let base: string;
let pinned: Server;
let pinnedBase: string;

async function listen(app: ReturnType<typeof createApp>): Promise<[Server, string]> {
  let s!: Server;
  await new Promise<void>((ok) => {
    s = app.listen(0, () => ok());
  });
  return [s, `http://127.0.0.1:${(s.address() as AddressInfo).port}`];
}

beforeAll(async () => {
  [server, base] = await listen(createApp({ webDist, routes: (a) => registerCurlRoutes(a) }));
  [pinned, pinnedBase] = await listen(
    createApp({
      webDist,
      routes: (a) => registerCurlRoutes(a, { publicUrl: 'https://musee.example.com' }),
    }),
  );
});

afterAll(async () => {
  await Promise.all([server, pinned].map((s) => new Promise<void>((ok) => s.close(() => ok()))));
});

describe('negotiation', () => {
  it('gives text to a curl User-Agent even when Accept contains text/html', async () => {
    const res = await fetch(`${base}/`, { headers: { 'User-Agent': 'curl/8.5.0', Accept: BROWSER } });
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it.each(['Wget/1.21', 'HTTPie/3.2.2', 'xh/0.22'])('gives text to %s', async (agent) => {
    const res = await fetch(`${base}/`, { headers: { 'User-Agent': agent, Accept: BROWSER } });
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('gives the React app to a browser', async () => {
    const res = await fetch(`${base}/`, { headers: { Accept: BROWSER, 'User-Agent': 'Mozilla/5.0' } });
    expect(res.headers.get('content-type')).toMatch(/^text\/html/);
    expect(await res.text()).toContain('<div id="root">');
  });

  it('gives text to a browser with ?format=texte', async () => {
    const res = await fetch(`${base}/?format=texte`, { headers: { Accept: BROWSER } });
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('sets Vary on Accept and User-Agent', async () => {
    const res = await fetch(`${base}/`, { headers: CURL });
    const vary = res.headers.get('vary') ?? '';
    expect(vary).toMatch(/Accept/i);
    expect(vary).toMatch(/User-Agent/i);
  });
});

describe('GET /', () => {
  it('is the home screen, with the Host header as base in dev', async () => {
    const res = await fetch(`${base}/`, { headers: CURL });
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(text).toBe(renderHome(makeCtx(base), getRooms()));
    expect(problems(text)).toEqual([]);
  });

  it('removes every ANSI code with ?nocolor=1', async () => {
    const coloured = await (await fetch(`${base}/`, { headers: CURL })).text();
    const plain = await (await fetch(`${base}/?nocolor=1`, { headers: CURL })).text();
    expect(coloured).toContain('\u001b[');
    expect(plain).not.toContain('\u001b');
  });

  it('prints PUBLIC_URL, never the Host header, once configured', async () => {
    const text = await (await fetch(`${pinnedBase}/`, { headers: CURL })).text();
    expect(text).toContain('curl -s https://musee.example.com/salles');
    expect(text).not.toContain('127.0.0.1');
  });
});

describe('text 404', () => {
  it('answers an unknown path to curl with status 404, text and commands', async () => {
    const res = await fetch(`${base}/nimporte/quoi`, { headers: CURL });
    const text = await res.text();
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(text).toContain('curl -s ');
    expect(problems(text)).toEqual([]);
  });

  it('leaves unknown pages to the SPA fallback for browsers', async () => {
    const res = await fetch(`${base}/nimporte/quoi`, { headers: { Accept: BROWSER } });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<div id="root">');
  });

  it('keeps the JSON 404 under /api, even for curl', async () => {
    const res = await fetch(`${base}/api/nimporte`, { headers: CURL });
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
  });
});
