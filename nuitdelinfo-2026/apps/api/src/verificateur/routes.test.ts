import { mkdtempSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import type {
  Analysis,
  DemoExample,
  MethodInfo,
  RegistreEntry,
} from '@app/shared';
import { createApp } from '../app.js';
import { LogStore } from '../logger.js';
import { DEMOS } from './demos.js';
import { MemoryClaimStore } from './registre.js';
import { registerVerificateurRoutes, type VerificateurOptions } from './routes.js';
import { HIGH_LEVEL_SENTENCE, WARNING_SENTENCE } from './wording.js';

const webDist = mkdtempSync(join(tmpdir(), 'verificateur-web-'));
writeFileSync(
  join(webDist, 'index.html'),
  '<!doctype html><title>app</title><div id="root"></div>',
);

interface Running {
  base: string;
  close: () => Promise<void>;
}

async function start(
  options: VerificateurOptions = {},
  logs?: LogStore,
): Promise<Running> {
  const app = createApp({
    webDist,
    ...(logs === undefined ? {} : { logs }),
    // The routes get the app's log store, so an AI failure reaches /api/logs.
    routes: (instance, appLogs) =>
      registerVerificateurRoutes(instance, {
        webDist,
        ...options,
        logs: appLogs,
      }),
  });
  const server: Server = await new Promise((resolve) => {
    const listening = app.listen(0, () => resolve(listening));
  });
  return {
    base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

function post(base: string, body: unknown): Promise<Response> {
  return fetch(`${base}/api/verifier`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

const FIABLE_TEXT =
  'Le 9 janvier 2007, Steve Jobs a présenté le premier iPhone lors de la ' +
  'Macworld à San Francisco. Sources : https://www.apple.com/newsroom et ' +
  'https://fr.wikipedia.org/wiki/IPhone';

describe('POST /api/verifier (JSON)', () => {
  let running: Running;

  beforeAll(async () => {
    // High limit here: this suite makes more than 10 requests on purpose.
    running = await start({ rateLimit: { limit: 100 } });
  });

  afterAll(async () => {
    await running.close();
  });

  it('returns 200 and an analysis for a valid text', async () => {
    const res = await post(running.base, { texte: FIABLE_TEXT });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
    const analysis = (await res.json()) as Analysis;
    expect(analysis.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(Number.isNaN(Date.parse(analysis.createdAt))).toBe(false);
    expect(analysis.ai).toEqual({ state: 'off', claims: [] });
    expect(analysis.disclaimer).toBe(`${WARNING_SENTENCE} ${HIGH_LEVEL_SENTENCE}`);
    expect(analysis.score).toBe(5);
    expect(analysis.level).toBe('high');
    expect(analysis.status).toBe('unverified');
  });

  it('gives the same verdict as the demo examples', async () => {
    const expected = [
      ['fiable', 5, 'high', 'unverified'],
      ['trompeur', -6, 'low', 'unverified'],
      ['incertain', 1, 'medium', 'unverified'],
      ['futur', 2, 'medium', 'projected'],
    ] as const;
    for (const [exemple, score, level, status] of expected) {
      const res = await post(running.base, { exemple });
      expect(res.status).toBe(200);
      const analysis = (await res.json()) as Analysis;
      expect([analysis.score, analysis.level, analysis.status]).toEqual([
        score,
        level,
        status,
      ]);
    }
  });

  it('accepts a mode override', async () => {
    const res = await post(running.base, { exemple: 'futur', mode: 'past' });
    const analysis = (await res.json()) as Analysis;
    expect(analysis.mode).toBe('past');
    expect(analysis.modeSource).toBe('user');
    expect(analysis.status).toBe('unverified');
  });

  it('returns 400 for a text shorter than 20 characters', async () => {
    const res = await post(running.base, { texte: 'trop court' });
    expect(res.status).toBe(400);
    expect((await res.json()) as { error: string }).toHaveProperty('error');
  });

  it('returns 400 for a text longer than 2,000 characters', async () => {
    const res = await post(running.base, { texte: 'a'.repeat(2001) });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an unknown example', async () => {
    const res = await post(running.base, { exemple: 'inconnu' });
    expect(res.status).toBe(400);
  });

  it('returns 400 with neither a text nor an example', async () => {
    expect((await post(running.base, {})).status).toBe(400);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await fetch(`${running.base}/api/verifier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ not json',
    });
    expect(res.status).toBe(400);
  });

  it('never returns a percentage or a probability of truth', async () => {
    const res = await post(running.base, { texte: FIABLE_TEXT });
    const analysis = (await res.json()) as Analysis;
    expect(Object.keys(analysis)).not.toContain('confidence');
    expect(Object.keys(analysis)).not.toContain('percentage');
    expect(Number.isInteger(analysis.score)).toBe(true);
    expect(['low', 'medium', 'high']).toContain(analysis.level);
    expect(JSON.stringify(analysis)).not.toMatch(/\d+\s?%/);
  });
});

describe('GET /api/verifier/exemples', () => {
  let running: Running;

  beforeAll(async () => {
    running = await start();
  });

  afterAll(async () => {
    await running.close();
  });

  it('returns the 4 demo examples', async () => {
    const res = await fetch(`${running.base}/api/verifier/exemples`);
    expect(res.status).toBe(200);
    const examples = (await res.json()) as DemoExample[];
    expect(examples.map((demo) => demo.id)).toEqual([
      'fiable',
      'trompeur',
      'incertain',
      'futur',
    ]);
    expect(examples).toEqual(DEMOS);
  });
});

describe('GET /api/methode', () => {
  let running: Running;

  beforeAll(async () => {
    running = await start();
  });

  afterAll(async () => {
    await running.close();
  });

  it('returns the rules, thresholds and AI calls', async () => {
    const res = await fetch(`${running.base}/api/methode`);
    expect(res.status).toBe(200);
    const method = (await res.json()) as MethodInfo;
    expect(method.rules.map((rule) => rule.id)).toContain('E1');
    expect(method.thresholds.past.low).toBe('≤ 0 points');
    expect(method.aiCallsPerAnalysis).toEqual({ web: 1, curl: 0 });
  });
});

const maxLine = (text: string) =>
  Math.max(...text.split('\n').map((line) => line.length));

function curlPost(base: string, fields: Record<string, string>): Promise<Response> {
  return fetch(`${base}/verifier`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
  });
}

const TROMPEUR_TEXT =
  'INCROYABLE !!! Des scientifiques ont prouvé que 100 % des gens qui ' +
  'regardent leur téléphone le soir perdent la mémoire.';

describe('POST /verifier (curl)', () => {
  let running: Running;

  beforeAll(async () => {
    running = await start({ rateLimit: { limit: 100 } });
  });

  afterAll(async () => {
    await running.close();
  });

  it('answers in plain text, 80 columns, no longer than 10 s', async () => {
    const started = Date.now();
    const res = await curlPost(running.base, { texte: TROMPEUR_TEXT });
    expect(Date.now() - started).toBeLessThan(10_000);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    const text = await res.text();
    expect(maxLine(text)).toBeLessThanOrEqual(80);
    expect(text).toContain('Niveau de preuve : faible (-6 points)');
  });

  it('gives the same verdict as the JSON route', async () => {
    const json = (await (
      await post(running.base, { texte: TROMPEUR_TEXT })
    ).json()) as Analysis;
    const text = await (await curlPost(running.base, { texte: TROMPEUR_TEXT })).text();
    const level = /Niveau de preuve : (\S+) \((-?\d+) points\)/.exec(text);
    expect(level?.[1]).toBe('faible');
    expect(Number(level?.[2])).toBe(json.score);
    expect(text).toContain('Statut : Non vérifié');
    expect(text).toContain(`Sources citées : ${json.citedSources}`);
    expect(text).toContain('Mode : passé (détecté)');
  });

  it('accepts a plain text body', async () => {
    const res = await fetch(`${running.base}/verifier`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: TROMPEUR_TEXT,
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('accepts mode=futur, mode=passé with an accent, and refuses others', async () => {
    expect(await (await curlPost(running.base, { texte: FIABLE_TEXT, mode: 'futur' })).text()).toContain(
      'Statut : Projeté',
    );
    expect(await (await curlPost(running.base, { texte: FIABLE_TEXT, mode: 'passé' })).text()).toContain(
      'Mode : passé (choisi)',
    );
    const bad = await curlPost(running.base, { texte: FIABLE_TEXT, mode: 'bidon' });
    expect(bad.status).toBe(400);
    expect(await bad.text()).toContain('Usage');
  });

  it('answers 400 with the usage line for a text that is too short', async () => {
    const res = await curlPost(running.base, { texte: 'court' });
    expect(res.status).toBe(400);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    const text = await res.text();
    expect(text).toContain('Usage');
    expect(maxLine(text)).toBeLessThanOrEqual(80);
  });

  it('GET /verifier explains the usage in 80 columns', async () => {
    const res = await fetch(`${running.base}/verifier`, { headers: { Accept: '*/*' } });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    const text = await res.text();
    expect(text).toContain('Usage');
    expect(maxLine(text)).toBeLessThanOrEqual(80);
  });

  it('GET /methode renders the rules in 80 columns', async () => {
    const res = await fetch(`${running.base}/methode`, { headers: { Accept: '*/*' } });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('E1');
    expect(maxLine(text)).toBeLessThanOrEqual(80);
  });

  it('GET /verifier and /methode give the app to browsers', async () => {
    for (const route of ['/verifier', '/methode']) {
      const res = await fetch(`${running.base}${route}`, {
        headers: { Accept: 'text/html,application/xhtml+xml' },
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toMatch(/^text\/html/);
      expect(await res.text()).toContain('<div id="root">');
    }
  });
});

const REGISTRE_TEXT =
  'Le 9 janvier 2007, Steve Jobs a présenté le premier iPhone lors de la ' +
  'Macworld à San Francisco, devant un public nombreux.';

function adminReset(base: string, token: string | null): Promise<Response> {
  return fetch(`${base}/api/registre`, {
    method: 'DELETE',
    ...(token === null ? {} : { headers: { Authorization: token } }),
  });
}

async function registreOf(base: string): Promise<RegistreEntry[]> {
  return (await (await fetch(`${base}/api/registre`)).json()) as RegistreEntry[];
}

describe('registre', () => {
  let running: Running;

  beforeAll(async () => {
    running = await start({
      rateLimit: { limit: 100 },
      adminToken: 'jeton-test',
    });
  });

  afterAll(async () => {
    await running.close();
  });

  beforeEach(async () => {
    expect((await adminReset(running.base, 'Bearer jeton-test')).status).toBe(
      204,
    );
  });

  it('stores a web analysis as a pending excerpt only', async () => {
    expect((await post(running.base, { texte: REGISTRE_TEXT })).status).toBe(
      200,
    );
    const entries = await registreOf(running.base);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.state).toBe('pending');
    expect(entries[0]?.channel).toBe('web');
    expect(entries[0]?.count).toBe(1);
    expect(entries[0]?.excerpt).toContain('Steve Jobs');
    expect(entries[0]?.excerpt.length).toBeLessThanOrEqual(120);
    expect(JSON.stringify(entries)).not.toContain(REGISTRE_TEXT);
  });

  it('never stores a demo example', async () => {
    expect((await post(running.base, { exemple: 'fiable' })).status).toBe(200);
    expect(await registreOf(running.base)).toEqual([]);
  });

  it('counts the same text once', async () => {
    expect((await post(running.base, { texte: REGISTRE_TEXT })).status).toBe(
      200,
    );
    expect(
      (await post(running.base, { texte: REGISTRE_TEXT.toUpperCase() })).status,
    ).toBe(200);
    const entries = await registreOf(running.base);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.count).toBe(2);
  });

  it('stores a curl analysis with its channel', async () => {
    expect(
      (await curlPost(running.base, { texte: REGISTRE_TEXT })).status,
    ).toBe(200);
    const entries = await registreOf(running.base);
    expect(entries[0]?.channel).toBe('curl');
  });

  it('lists the registre in plain text, 80 columns', async () => {
    await post(running.base, { texte: REGISTRE_TEXT });
    const res = await fetch(`${running.base}/registre`, {
      headers: { Accept: '*/*' },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    const text = await res.text();
    expect(text).toContain('Registre temporaire (non conservé au redémarrage)');
    expect(text).toContain('aucun lien vers /expo');
    expect(text).toContain('«');
    expect(text).not.toContain(REGISTRE_TEXT);
    expect(maxLine(text)).toBeLessThanOrEqual(80);
  });

  it('gives the app to browsers', async () => {
    const res = await fetch(`${running.base}/registre`, {
      headers: { Accept: 'text/html,application/xhtml+xml' },
    });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<div id="root">');
  });

  it('refuses a wrong or missing admin token', async () => {
    expect((await adminReset(running.base, 'Bearer mauvais')).status).toBe(401);
    expect((await adminReset(running.base, null)).status).toBe(401);
  });
});

describe('registre without ADMIN_TOKEN', () => {
  let running: Running;

  beforeAll(async () => {
    running = await start({ adminToken: '' });
  });

  afterAll(async () => {
    await running.close();
  });

  it('does not exist (404) without the token', async () => {
    expect((await adminReset(running.base, 'Bearer jeton-test')).status).toBe(
      404,
    );
  });
});

/** The text of the encoding tests, with its é (U+00E9) in UTF-8. */
const ACCENT_TEXT = 'En 2041, on a 100 % raison, preuve é, nette.';

/** The same text as a windows-1252 shell sends it: 0xE9, not 0xC3 0xA9. */
function cp1252(): Buffer[] {
  return [
    Buffer.from('En 2041, on a 100 % raison, preuve ', 'latin1'),
    Buffer.from([0xe9]),
    Buffer.from(', nette.', 'latin1'),
  ];
}

describe('POST /verifier (curl encoding)', () => {
  let running: Running;
  const store = new MemoryClaimStore();

  beforeAll(async () => {
    running = await start({ rateLimit: { limit: 100 }, store });
  });

  afterAll(async () => {
    await running.close();
  });

  beforeEach(() => {
    store.reset();
  });

  const excerpt = () => store.list(1)[0]?.excerpt;

  it('reads a percent-encoded windows-1252 é as é', async () => {
    // What `curl --data-urlencode texte@file` sends on Windows.
    const body = Buffer.concat([
      Buffer.from('texte=En+2041%2C+on+a+100+%25+raison%2C+preuve+%E9', 'latin1'),
      Buffer.from('%2C+nette.', 'latin1'),
    ]);
    const res = await fetch(`${running.base}/verifier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    expect(res.status).toBe(200);
    expect(excerpt()).toBe(ACCENT_TEXT);
  });

  it('reads a raw body with a windows-1252 é as é', async () => {
    // What `curl -d @fichier` sends: the bytes, unencoded, with no field.
    const res = await fetch(`${running.base}/verifier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: Buffer.concat(cp1252()),
    });
    expect(res.status).toBe(200);
    expect(excerpt()).toBe(ACCENT_TEXT);
  });

  it('reads raw form fields with a windows-1252 é as é', async () => {
    // What `curl -d "texte=..."` sends: the bytes, unencoded.
    const res = await fetch(`${running.base}/verifier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: Buffer.concat([Buffer.from('texte=', 'latin1'), ...cp1252()]),
    });
    expect(res.status).toBe(200);
    expect(excerpt()).toBe(ACCENT_TEXT);
  });

  it('leaves a UTF-8 é unchanged', async () => {
    const res = await fetch(`${running.base}/verifier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ texte: ACCENT_TEXT }).toString(),
    });
    expect(res.status).toBe(200);
    expect(excerpt()).toBe(ACCENT_TEXT);
  });
});

describe('AI assistance', () => {
  const AI_TEXT = 'En 2041, on a 100 % raison, preuve nette.';
  const AI_CLAIMS = [
    {
      text: 'En 2041, on a raison.',
      kind: 'forecast',
      toCheck: ['Quelle source pour cette date ?'],
    },
  ];
  interface Calls {
    count: number;
  }
  function aiFetch(calls: Calls, fail = false): typeof fetch {
    const impl = async (): Promise<Response> => {
      calls.count += 1;
      if (fail) throw new Error('réseau coupé');
      return Response.json({
        choices: [
          { message: { content: JSON.stringify({ claims: AI_CLAIMS }) } },
        ],
      });
    };
    return impl as typeof fetch;
  }
  const verdictOf = (analysis: Analysis) => ({
    mode: analysis.mode,
    modeSource: analysis.modeSource,
    score: analysis.score,
    level: analysis.level,
    status: analysis.status,
    citedSources: analysis.citedSources,
    hits: analysis.hits,
    toHelp: analysis.toHelp,
    notChecked: analysis.notChecked,
    explanation: analysis.explanation,
  });

  it('gives the same verdict with AI ok, failing and off', async () => {
    const off = await start({
      rateLimit: { limit: 100 },
      ai: { apiKey: '', model: '' },
    });
    const okCalls: Calls = { count: 0 };
    const ok = await start({
      rateLimit: { limit: 100 },
      ai: { apiKey: 'clé', model: 'modèle', fetch: aiFetch(okCalls) },
    });
    const failCalls: Calls = { count: 0 };
    const fail = await start({
      rateLimit: { limit: 100 },
      ai: { apiKey: 'clé', model: 'modèle', fetch: aiFetch(failCalls, true) },
    });
    try {
      const offAnalysis = (await (
        await post(off.base, { texte: AI_TEXT })
      ).json()) as Analysis;
      const okAnalysis = (await (
        await post(ok.base, { texte: AI_TEXT })
      ).json()) as Analysis;
      const failAnalysis = (await (
        await post(fail.base, { texte: AI_TEXT })
      ).json()) as Analysis;

      expect(offAnalysis.ai).toEqual({ state: 'off', claims: [] });
      expect(okAnalysis.ai.state).toBe('ok');
      expect(okAnalysis.ai.claims).toHaveLength(1);
      expect(failAnalysis.ai).toEqual({ state: 'unavailable', claims: [] });
      expect(verdictOf(okAnalysis)).toEqual(verdictOf(offAnalysis));
      expect(verdictOf(failAnalysis)).toEqual(verdictOf(offAnalysis));
      expect(okCalls.count).toBe(1);
      expect(failCalls.count).toBe(1);
    } finally {
      await Promise.all([off.close(), ok.close(), fail.close()]);
    }
  });

  it('answers every example from the committed cache, no live call', async () => {
    const calls: Calls = { count: 0 };
    const running = await start({
      rateLimit: { limit: 100 },
      ai: { apiKey: 'clé', model: 'modèle', fetch: aiFetch(calls) },
    });
    try {
      expect((await curlPost(running.base, { texte: AI_TEXT })).status).toBe(
        200,
      );
      for (const demo of DEMOS) {
        const analysis = (await (
          await post(running.base, { exemple: demo.id })
        ).json()) as Analysis;
        expect(analysis.ai.state).toBe('cached');
        expect(analysis.ai.claims.length).toBeGreaterThan(0);
      }
      expect(calls.count).toBe(0);
    } finally {
      await running.close();
    }
  });

  it('reads the cache even when the network would fail', async () => {
    const calls: Calls = { count: 0 };
    const running = await start({
      rateLimit: { limit: 100 },
      ai: { apiKey: 'clé', model: 'modèle', fetch: aiFetch(calls, true) },
    });
    try {
      for (const demo of DEMOS) {
        const analysis = (await (
          await post(running.base, { exemple: demo.id })
        ).json()) as Analysis;
        expect(analysis.ai.state).toBe('cached');
      }
      expect(calls.count).toBe(0);
    } finally {
      await running.close();
    }
  });

  it('logs an AI failure to /api/logs', async () => {
    const logs = new LogStore();
    const running = await start(
      {
        rateLimit: { limit: 100 },
        ai: { apiKey: 'clé', model: 'modèle', fetch: aiFetch({ count: 0 }, true) },
      },
      logs,
    );
    try {
      expect((await post(running.base, { texte: AI_TEXT })).status).toBe(200);
      const entries = (await (
        await fetch(`${running.base}/api/logs`)
      ).json()) as { route: string; message: string }[];
      expect(
        entries.some(
          (entry) =>
            entry.route === 'POST /api/verifier (IA)' &&
            entry.message === 'réseau coupé',
        ),
      ).toBe(true);
    } finally {
      await running.close();
    }
  });

  it('shows the model on /api/methode, and none without a key', async () => {
    const on = await start({ ai: { apiKey: 'clé', model: 'modèle-json' } });
    const off = await start({ ai: { apiKey: '', model: '' } });
    try {
      const onMethod = (await (
        await fetch(`${on.base}/api/methode`)
      ).json()) as MethodInfo;
      const offMethod = (await (
        await fetch(`${off.base}/api/methode`)
      ).json()) as MethodInfo;
      expect(onMethod.model).toBe('modèle-json');
      expect(onMethod.aiCallsPerAnalysis).toEqual({ web: 1, curl: 0 });
      expect(offMethod.model).toBeNull();
    } finally {
      await Promise.all([on.close(), off.close()]);
    }
  });
});

const TAG = /<[a-zA-Z/!][^>]*>/;

describe('printed base URL', () => {
  const saved = process.env.PUBLIC_URL;

  afterEach(() => {
    if (saved === undefined) delete process.env.PUBLIC_URL;
    else process.env.PUBLIC_URL = saved;
  });

  it('prints no <site> and no HTML tag on any text screen', async () => {
    delete process.env.PUBLIC_URL;
    const running = await start({ rateLimit: { limit: 100 } });
    try {
      const help = await (await fetch(`${running.base}/verifier`)).text();
      const method = await (await fetch(`${running.base}/methode`)).text();
      const usage = await (
        await curlPost(running.base, { texte: FIABLE_TEXT, mode: 'bidon' })
      ).text();
      const verdict = await (
        await curlPost(running.base, { texte: TROMPEUR_TEXT })
      ).text();
      const registre = await (await fetch(`${running.base}/registre`)).text();
      for (const text of [help, method, usage, verdict, registre]) {
        expect(text).not.toContain('<site>');
        expect(text).not.toMatch(TAG);
      }
      expect(help).toContain(`${running.base}/verifier`);
      expect(method).toContain(`${running.base}/verifier`);
      expect(usage).toContain(`${running.base}/verifier`);
    } finally {
      await running.close();
    }
  });

  it('prints PUBLIC_URL as is when it is set', async () => {
    process.env.PUBLIC_URL = 'https://museum.example';
    const running = await start();
    try {
      const help = await (await fetch(`${running.base}/verifier`)).text();
      const method = await (await fetch(`${running.base}/methode`)).text();
      expect(help).toContain('https://museum.example/verifier');
      expect(method).toContain('https://museum.example/verifier');
    } finally {
      await running.close();
    }
  });
});

describe('rate limit', () => {
  let running: Running;

  beforeAll(async () => {
    running = await start({ rateLimit: { limit: 2, windowMs: 60_000 } });
  });

  afterAll(async () => {
    await running.close();
  });

  it('returns 429 after the limit', async () => {
    expect((await post(running.base, { exemple: 'fiable' })).status).toBe(200);
    expect((await post(running.base, { exemple: 'fiable' })).status).toBe(200);
    const res = await post(running.base, { exemple: 'fiable' });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({
      error: 'Trop de vérifications : réessayez dans une minute.',
    });
  });
});
