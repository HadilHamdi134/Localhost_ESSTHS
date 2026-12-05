// Optional task 8 of the Data Detective spec: the admin reset of the journal.
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import type { EnqueteDecision } from '@app/shared';
import { createApp } from '../app.js';
import { registerMuseumRoutes } from '../museum-routes.js';
import { createLimiter } from './limiter.js';
import { type EnqueteOptions, registerEnqueteRoutes } from './routes.js';

const servers: Server[] = [];

async function start(options: EnqueteOptions): Promise<string> {
  const app = createApp({
    webDist: '',
    routes: (a) => {
      registerMuseumRoutes(a);
      registerEnqueteRoutes(a, { limiter: createLimiter({ limit: 100_000 }), ...options });
    },
  });
  const server = await new Promise<Server>((ok) => {
    const s = app.listen(0, () => ok(s));
  });
  servers.push(server);
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise<void>((ok) => s.close(() => ok()))));
});

const TOKEN = 'jeton-de-test-0123456789';
const reset = (base: string, authorization?: string) =>
  fetch(`${base}/api/enquete/decisions`, {
    method: 'DELETE',
    ...(authorization === undefined ? {} : { headers: { Authorization: authorization } }),
  });
const save = (base: string) =>
  fetch(`${base}/api/enquete/regard-webb/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenario: 'doublon', choice: 'accept', reason: 'Une raison assez longue.' }),
  });
const journal = async (base: string): Promise<EnqueteDecision[]> =>
  (await (await fetch(`${base}/api/enquete/regard-webb/decisions`)).json()) as EnqueteDecision[];

describe('DELETE /api/enquete/decisions', () => {
  it('empties the journal with the right token (204)', async () => {
    const base = await start({ adminToken: TOKEN });
    await save(base);
    await save(base);
    expect(await journal(base)).toHaveLength(2);
    const res = await reset(base, `Bearer ${TOKEN}`);
    expect(res.status).toBe(204);
    expect(await res.text()).toBe('');
    expect(await journal(base)).toEqual([]);
  });

  it('answers 401 without a token, with a wrong one, or with another scheme; the journal stays', async () => {
    const base = await start({ adminToken: TOKEN });
    await save(base);
    for (const header of [undefined, '', 'Bearer', 'Bearer ', 'Bearer faux', `Basic ${TOKEN}`, TOKEN, `Bearer ${TOKEN}x`, `Bearer ${TOKEN.slice(1)}`]) {
      const res = await reset(base, header);
      expect(res.status, String(header)).toBe(401);
      expect(res.headers.get('www-authenticate')).toBe('Bearer');
    }
    expect(await journal(base)).toHaveLength(1);
  });

  it('is off (404) when no token is configured, even if one is sent', async () => {
    for (const adminToken of [undefined, '']) {
      const base = await start({ adminToken });
      await save(base);
      expect((await reset(base, 'Bearer ')).status).toBe(404);
      expect((await reset(base, 'Bearer x')).status).toBe(404);
      expect(await journal(base)).toHaveLength(1);
    }
  });

  it('is not an enquête: /api/enquete/decisions is no exhibit id for GET', async () => {
    const base = await start({ adminToken: TOKEN });
    expect((await fetch(`${base}/api/enquete/decisions`)).status).toBe(404);
  });

  it('slows down a guessing person: the 11th attempt in a minute is a 429', async () => {
    const base = await start({ adminToken: TOKEN });
    for (let i = 0; i < 10; i++) expect((await reset(base, 'Bearer faux')).status).toBe(401);
    expect((await reset(base, 'Bearer faux')).status).toBe(429);
    expect((await reset(base, `Bearer ${TOKEN}`)).status).toBe(429);
  });
});
