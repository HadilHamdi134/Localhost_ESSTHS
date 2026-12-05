// Test 10 of the Data Detective spec: the curl screen of an enquête.
import { mkdtempSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { Enquete, EnqueteDecision } from '@app/shared';
import { createApp } from '../app.js';
import { getExhibit } from '../data.js';
import { registerEnqueteRoutes } from '../enquete/routes.js';
import { buildEnquete } from '../enquete/scenarios.js';
import { registerMuseumRoutes } from '../museum-routes.js';
import { makeCtx, stripAnsi } from './ansi.js';
import { JOURNAL_LINES, journalStamp, renderEnquete } from './enquete.js';
import { registerCurlRoutes } from './routes.js';
import { HOST_45, HOST_52, HOST_SPEC, commandsOf, parseCurl, problems } from './testkit.js';

const exhibit = getExhibit('regard-webb');
if (!exhibit) throw new Error('regard-webb is missing');
const enquete = buildEnquete(exhibit) as Enquete;

function decision(n: number, reason: string, scenario: EnqueteDecision['scenario'] = 'manquante'): EnqueteDecision {
  return {
    id: `d${n}`,
    exhibitId: 'regard-webb',
    scenario,
    choice: n % 2 === 0 ? 'leave' : 'accept',
    reason,
    at: `2026-12-04T00:${String(10 + n).padStart(2, '0')}:00.000Z`,
    initial: { sentence: '2 sources citées → Documenté', level: 'documented' },
    corrected: { sentence: '1 site distinct → À confirmer', level: 'to-confirm' },
  };
}

const render = (host: string, color: boolean, decisions: EnqueteDecision[] = []): string =>
  renderEnquete(makeCtx(host, color), enquete, decisions);

describe('renderEnquete', () => {
  for (const host of [HOST_SPEC, HOST_45, HOST_52]) {
    for (const color of [true, false]) {
      it(`is clean text of at most 80 columns (${host.length}-character host, colour ${color})`, () => {
        const text = render(host, color, [
          decision(1, 'Sans date de consultation, on ne sait pas quand la source a été lue.'),
        ]);
        expect(problems(text)).toEqual([]);
        expect(text.includes('\u001b')).toBe(color);
      });
    }
  }

  it('shows the result, the rule, the real sources, the limits and the three anomalies', () => {
    const text = stripAnsi(render(HOST_SPEC, true));
    expect(text).toContain('ENQUÊTE · UN NOUVEL ŒIL DANS LE CIEL (2021)');
    expect(text).toContain('INDICE DE PREUVE : 2 sites distincts → [ Documenté ]');
    for (const sentence of enquete.rule) expect(text.replace(/\s+/g, ' ')).toContain(sentence.slice(0, 40));
    for (const row of enquete.rows) expect(text).toContain(row.label);
    expect(text).toContain('LIMITES');
    for (const s of enquete.scenarios) {
      expect(text).toContain(s.title.toUpperCase());
      expect(text).toContain(`Après correction (règle ${s.rule})`);
    }
    expect(text).toMatch(/1 site distinct +→ À confirmer/);
    expect(text).toContain('lancement : 2021 ≠ 2022');
    expect(text).toContain('À vérifier');
    expect(text).toContain('Aucune décision pour l\'instant.');
  });

  it('writes the level in full, not only in colour', () => {
    const text = render(HOST_SPEC, false);
    for (const label of ['Documenté', 'À confirmer', 'À vérifier']) expect(text).toContain(label);
    expect(text).not.toContain('\u001b');
  });

  it('prints the five newest decisions, newest first as given, each on its own lines', () => {
    const decisions = [6, 5, 4, 3, 2, 1].map((n) => decision(n, `Raison numéro ${n}, assez longue.`));
    const text = stripAnsi(render(HOST_SPEC, true, decisions));
    for (const n of [6, 5, 4, 3, 2]) expect(text).toContain(`Raison numéro ${n}`);
    expect(text).not.toContain('Raison numéro 1,');
    expect(JOURNAL_LINES).toBe(5);
    expect(text.indexOf('Raison numéro 6')).toBeLessThan(text.indexOf('Raison numéro 5'));
    expect(text).toContain("04/12 01:16 · Manquante · Laisser l'anomalie à vérifier");
  });

  it('prints a reason on one logical line, whatever the store holds', () => {
    const hostile = decision(1, 'ligne un\nligne deux \u001b[31mrouge\u001b[0m \u001b]0;titre\u0007 fin\ttab');
    const text = render(HOST_SPEC, false, [hostile]);
    expect(text).not.toContain('\u001b');
    expect(text).not.toContain('\u0007');
    expect(text).not.toContain('\t');
    expect(stripAnsi(text).replace(/\s+/g, ' ')).toContain('ligne un ligne deux rouge fin tab');
    expect(problems(text)).toEqual([]);
  });

  it('keeps a very long unbroken reason inside the 80 columns', () => {
    const long = decision(1, 'x'.repeat(200));
    expect(problems(render(HOST_SPEC, true, [long]))).toEqual([]);
  });

  it('names an unknown scenario by its id instead of failing', () => {
    const odd = { ...decision(1, 'Une raison assez longue.'), scenario: 'autre' } as unknown as EnqueteDecision;
    expect(stripAnsi(render(HOST_SPEC, false, [odd]))).toContain('autre');
  });

  it('formats the journal stamp in Paris time and survives a bad date', () => {
    expect(journalStamp('2026-12-04T00:12:00.000Z')).toBe('04/12 01:12');
    expect(journalStamp('2026-07-04T00:12:00.000Z')).toBe('04/07 02:12');
    expect(journalStamp('pas une date')).toBe('');
  });

  it('prints only commands that exist, with the base URL', () => {
    const commands = commandsOf(render(HOST_SPEC, true));
    expect(commands).toEqual([`curl -s ${HOST_SPEC}/expo/regard-webb`, `curl -s ${HOST_SPEC}/aide`]);
  });

  it('does not change the real data (enquête rendered from a frozen copy)', () => {
    const before = JSON.stringify(getExhibit('regard-webb'));
    render(HOST_SPEC, true);
    expect(JSON.stringify(getExhibit('regard-webb'))).toBe(before);
  });
});

// ---- the routes, with the real decisions routes behind them ----------------

const webDist = mkdtempSync(join(tmpdir(), 'curl-enquete-'));
writeFileSync(join(webDist, 'index.html'), '<!doctype html><title>app</title><div id="root"></div>');
const CURL = { 'User-Agent': 'curl/8.5.0', Accept: '*/*' };
const BROWSER = 'text/html,application/xhtml+xml,*/*;q=0.8';

async function start(withDecisions: boolean): Promise<{ server: Server; base: string }> {
  const app = createApp({
    webDist,
    routes: (a) => {
      registerMuseumRoutes(a);
      if (withDecisions) registerEnqueteRoutes(a);
      registerCurlRoutes(a, { publicUrl: HOST_SPEC });
    },
  });
  let server!: Server;
  await new Promise<void>((ok) => {
    server = app.listen(0, () => ok());
  });
  return { server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

const live = await start(true);
const bare = await start(false);
afterAll(() =>
  Promise.all([live, bare].map((s) => new Promise<void>((ok) => s.server.close(() => ok())))),
);

describe('GET /expo/regard-webb/enquete', () => {
  it('gives text to curl, and the React app to a browser', async () => {
    const text = await fetch(`${live.base}/expo/regard-webb/enquete`, { headers: CURL });
    expect(text.status).toBe(200);
    expect(text.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(problems(await text.text())).toEqual([]);
    const page = await fetch(`${live.base}/expo/regard-webb/enquete`, {
      headers: { Accept: BROWSER, 'User-Agent': 'Mozilla/5.0' },
    });
    expect(await page.text()).toContain('<div id="root">');
  });

  it('shows a decision saved through the API, and ?nocolor=1 has no colour', async () => {
    const saved = await fetch(`${live.base}/api/enquete/regard-webb/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scenario: 'incoherente',
        choice: 'accept',
        reason: 'Écrire à jean@example.com ou au 06 12 34 56 78 pour corriger.',
      }),
    });
    expect(saved.status).toBe(201);
    const text = await (await fetch(`${live.base}/expo/regard-webb/enquete?nocolor=1`, { headers: CURL })).text();
    expect(text).not.toContain('\u001b');
    expect(text).toContain('Incohérente · Accepter la correction proposée');
    expect(text).toContain('[e-mail masqué]');
    expect(text).toContain('[téléphone masqué]');
    expect(text).not.toContain('jean@example.com');
    expect(problems(text)).toEqual([]);
  });

  it('works without the decisions routes: an empty journal', async () => {
    const res = await fetch(`${bare.base}/expo/regard-webb/enquete`, { headers: CURL });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Aucune décision pour l'instant.");
  });

  it('gives a text 404 to an exhibit without an enquête, and to an unknown one', async () => {
    for (const id of ['le-prompt', 'nexiste-pas', '__proto__', 'constructor']) {
      const res = await fetch(`${live.base}/expo/${id}/enquete`, { headers: CURL });
      expect(res.status, id).toBe(404);
      expect(res.headers.get('content-type'), id).toBe('text/plain; charset=utf-8');
    }
  });

  it('is announced by /expo/regard-webb and /aide as a command that works', async () => {
    const expo = await (await fetch(`${live.base}/expo/regard-webb`, { headers: CURL })).text();
    const aide = await (await fetch(`${live.base}/aide`, { headers: CURL })).text();
    const wanted = `curl -s ${HOST_SPEC}/expo/regard-webb/enquete`;
    expect(commandsOf(expo)).toContain(wanted);
    expect(commandsOf(aide)).toContain(wanted);
    expect(stripAnsi(aide)).toContain('# Essayez : Un nouvel œil dans le ciel → Pourquoi ce statut ?');
    const { url } = parseCurl(wanted);
    const run = await fetch(`${live.base}${url.slice(HOST_SPEC.length)}`, { headers: CURL });
    expect(run.status).toBe(200);
  });

  it('is not announced on an exhibit without an enquête', async () => {
    const expo = await (await fetch(`${live.base}/expo/le-prompt`, { headers: CURL })).text();
    expect(expo).not.toContain('/enquete');
  });
});
