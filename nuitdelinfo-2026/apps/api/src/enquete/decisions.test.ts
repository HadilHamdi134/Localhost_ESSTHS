import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import type { EnqueteDecision } from '@app/shared';
import { createApp } from '../app.js';
import { getExhibit, getExhibits } from '../data.js';
import { registerMuseumRoutes } from '../museum-routes.js';
import { createLimiter } from './limiter.js';
import { type EnqueteOptions, registerEnqueteRoutes } from './routes.js';
import { MemoryDecisionStore } from './store.js';

const ESC = String.fromCharCode(27);
const servers: Server[] = [];

async function start(options: EnqueteOptions = {}): Promise<string> {
  const app = createApp({
    webDist: '',
    routes: (a) => {
      registerMuseumRoutes(a);
      registerEnqueteRoutes(a, options);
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

const open = () => ({ limiter: createLimiter({ limit: 100_000 }) });

const post = (base: string, body: unknown, id = 'regard-webb', headers: Record<string, string> = {}) =>
  fetch(`${base}/api/enquete/${id}/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const valid = { scenario: 'incoherente', choice: 'accept', reason: 'Une raison assez longue.' };

describe('8. POST /api/enquete/:id/decision', () => {
  it('stores a valid decision and answers 201 with the stamped decision', async () => {
    let n = 0;
    const base = await start({
      ...open(),
      now: () => new Date('2026-12-04T01:12:00.000Z'),
      newId: () => `id-${++n}`,
    });
    const res = await post(base, valid);
    expect(res.status).toBe(201);
    expect((await res.json()) as EnqueteDecision).toEqual({
      id: 'id-1',
      exhibitId: 'regard-webb',
      scenario: 'incoherente',
      choice: 'accept',
      reason: 'Une raison assez longue.',
      at: '2026-12-04T01:12:00.000Z',
      initial: { sentence: '2 sources citées → Documenté', level: 'documented' },
      corrected: { sentence: 'lancement : 2021 ≠ 2022 → À vérifier', level: 'to-check' },
    });
  });

  it('lists the decisions newest first, as soon as they are stored', async () => {
    const base = await start(open());
    await post(base, { ...valid, scenario: 'doublon', reason: 'La première décision' });
    await post(base, { ...valid, choice: 'leave', reason: 'La deuxième décision' });
    const list = (await (await fetch(`${base}/api/enquete/regard-webb/decisions`)).json()) as EnqueteDecision[];
    expect(list.map((d) => d.reason)).toEqual(['La deuxième décision', 'La première décision']);
    expect(list.map((d) => d.choice)).toEqual(['leave', 'accept']);
  });

  it('stores and returns the cleaned reason, never the raw one', async () => {
    const base = await start(open());
    const raw = `${ESC}[31mrouge${ESC}[0m très\nbien vérifié, écrire à jean@example.fr ou 06 12 34 56 78`;
    const res = await post(base, { ...valid, reason: raw });
    expect(res.status).toBe(201);
    const decision = (await res.json()) as EnqueteDecision;
    expect(decision.reason).toBe('rouge très bien vérifié, écrire à [e-mail masqué] ou [téléphone masqué]');
    const list = (await (await fetch(`${base}/api/enquete/regard-webb/decisions`)).json()) as EnqueteDecision[];
    expect(JSON.stringify(list)).not.toMatch(/jean@|06 12|\\u001b/);
  });

  it.each([
    ['an unknown scenario', { ...valid, scenario: 'nimporte' }],
    ['a scenario with the wrong case', { ...valid, scenario: 'Doublon' }],
    ['a prototype name as scenario', { ...valid, scenario: '__proto__' }],
    ['a missing scenario', { choice: 'accept', reason: valid.reason }],
    ['a non-string scenario', { ...valid, scenario: 3 }],
    ['an unknown choice', { ...valid, choice: 'maybe' }],
    ['a missing choice', { scenario: 'doublon', reason: valid.reason }],
    ['a reason of 9 characters', { ...valid, reason: 'neuf cara' }],
    ['a reason of 201 characters', { ...valid, reason: 'é'.repeat(201) }],
    ['a reason that is only control characters', { ...valid, reason: '\u0000\u0001\n\t\r\u0007 \u001b[0m' }],
    ['a reason that is 10 characters of which 5 are control characters', { ...valid, reason: `a\nb\tc\u0000d\u0001e${ESC}[31m` }],
    ['a missing reason', { scenario: 'doublon', choice: 'accept' }],
    ['a non-string reason', { ...valid, reason: 12345678901234 }],
    ['an array body', [valid]],
    ['a null body', 'null'],
  ])('answers 400 in French to %s', async (_name, body) => {
    const base = await start(open());
    const res = await post(base, body);
    expect(res.status).toBe(400);
    const { error } = (await res.json()) as { error: string };
    expect(error).toMatch(/\S/);
    expect(error).toMatch(/Anomalie|Choix|raison|Requête/);
    const list = (await (await fetch(`${base}/api/enquete/regard-webb/decisions`)).json()) as unknown[];
    expect(list).toEqual([]);
  });

  it('accepts a reason of exactly 10 and exactly 200 characters, measured after cleaning', async () => {
    const base = await start(open());
    expect((await post(base, { ...valid, reason: 'é'.repeat(10) })).status).toBe(201);
    expect((await post(base, { ...valid, reason: 'é'.repeat(200) })).status).toBe(201);
    // 9 visible characters, padded with spaces and newlines up to 30: still too short.
    expect((await post(base, { ...valid, reason: `  \n${'é'.repeat(9)}\n  ` })).status).toBe(400);
  });

  it('answers a clean 400 to a body that is not JSON, and 413 to one that is too big', async () => {
    const base = await start(open());
    const broken = await post(base, '{not json');
    expect(broken.status).toBe(400);
    expect(await broken.json()).toEqual({ error: 'Requête invalide.' });
    const big = await post(base, { ...valid, reason: 'x'.repeat(5000) });
    expect(big.status).toBe(413);
    expect(big.headers.get('content-type')).toMatch(/application\/json/);
  });

  it('answers 404 for an exhibit without enquête, valid body or not', async () => {
    const base = await start(open());
    const others = getExhibits().filter((e) => e.id !== 'regard-webb');
    expect(others.length).toBeGreaterThan(0);
    for (const e of others) {
      expect((await post(base, valid, e.id)).status, e.id).toBe(404);
      expect((await fetch(`${base}/api/enquete/${e.id}/decisions`)).status, e.id).toBe(404);
    }
    expect((await post(base, valid, 'constructor')).status).toBe(404);
  });

  it('keeps at most 50 decisions in the list, newest first', async () => {
    const base = await start(open());
    for (let n = 1; n <= 60; n++) await post(base, { ...valid, reason: `Décision numéro ${n}` });
    const list = (await (await fetch(`${base}/api/enquete/regard-webb/decisions`)).json()) as EnqueteDecision[];
    expect(list).toHaveLength(50);
    expect(list[0]?.reason).toBe('Décision numéro 60');
    expect(list.at(-1)?.reason).toBe('Décision numéro 11');
  });

  it('drops the oldest decision when the store is full: the 501st replaces the 1st', async () => {
    const store = new MemoryDecisionStore();
    const base = await start({ ...open(), store });
    for (let n = 1; n <= 501; n++) await post(base, { ...valid, reason: `Décision numéro ${n}` });
    const all = store.list('regard-webb', 10_000);
    expect(all).toHaveLength(500);
    expect(all[0]?.reason).toBe('Décision numéro 501');
    expect(all.at(-1)?.reason).toBe('Décision numéro 2');
  }, 30_000);

  it('answers 429 to the 11th POST of a minute from one IP, and only to that IP', async () => {
    const base = await start({ limiter: createLimiter({ now: () => 0 }) });
    const same = { 'X-Forwarded-For': '203.0.113.5' };
    for (let n = 1; n <= 10; n++) expect((await post(base, valid, 'regard-webb', same)).status, `#${n}`).toBe(201);
    const refused = await post(base, valid, 'regard-webb', same);
    expect(refused.status).toBe(429);
    expect(await refused.json()).toEqual({ error: 'Trop de décisions : réessayez dans une minute.' });
    expect((await post(base, valid, 'regard-webb', { 'X-Forwarded-For': '203.0.113.6' })).status).toBe(201);
    const list = (await (await fetch(`${base}/api/enquete/regard-webb/decisions`)).json()) as unknown[];
    expect(list).toHaveLength(11);
  });

  it('also counts invalid requests against the limit', async () => {
    const base = await start({ limiter: createLimiter({ limit: 3, now: () => 0 }) });
    for (let n = 0; n < 3; n++) expect((await post(base, { ...valid, choice: 'x' })).status).toBe(400);
    expect((await post(base, valid)).status).toBe(429);
  });

  it('never changes the museum data, whatever the decisions', async () => {
    const base = await start(open());
    const url = `${base}/api/exhibits/regard-webb`;
    const before = await (await fetch(url)).text();
    for (const scenario of ['doublon', 'manquante', 'incoherente']) {
      await post(base, { ...valid, scenario, choice: 'accept' });
      await post(base, { ...valid, scenario, choice: 'leave' });
    }
    expect(await (await fetch(url)).text()).toBe(before);
    expect(JSON.stringify(getExhibit('regard-webb'))).toBe(before);
  });

  it('serves the journal with no-store, so a reload always shows the latest', async () => {
    const base = await start(open());
    const res = await fetch(`${base}/api/enquete/regard-webb/decisions`);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
