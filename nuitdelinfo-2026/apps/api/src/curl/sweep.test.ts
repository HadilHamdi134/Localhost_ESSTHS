// Data-driven sweep: every room, exhibit and tour step, on two hosts, with and
// without colour, and every command a screen prints, run exactly as printed.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { Exhibit, Room, RoomSummary, TourEntry } from '@app/shared';
import { createApp } from '../app.js';
import {
  ORIGIN_LABELS,
  STATUS_LABELS,
  getExhibit,
  getExhibits,
  getRooms,
  getTour,
} from '../data.js';
import { ENQUETES } from '../enquete/scenarios.js';
import { registerMuseumRoutes } from '../museum-routes.js';
import { registerVerificateurRoutes } from '../verificateur/routes.js';
import { stripAnsi } from './ansi.js';
import { registerCurlRoutes } from './routes.js';
import stringWidth from 'string-width';
import { HOST_SPEC, HOST_45, HOST_52, commandsOf, isCommandLine, parseCurl, problems } from './testkit.js';

const webDist = mkdtempSync(join(tmpdir(), 'curl-sweep-'));
writeFileSync(join(webDist, 'index.html'), '<!doctype html><title>app</title><div id="root"></div>');

const CURL = { 'User-Agent': 'curl/8.5.0', Accept: '*/*' };
const BROWSER = 'text/html,application/xhtml+xml,*/*;q=0.8';

interface Site {
  host: string;
  base: string;
  server: Server;
}

async function start(host: string): Promise<Site> {
  const app = createApp({
    webDist,
    routes: (a) => {
      registerMuseumRoutes(a);
      registerVerificateurRoutes(a, { webDist, rateLimit: { limit: 100_000 } });
      registerCurlRoutes(a, { publicUrl: host });
    },
  });
  let server!: Server;
  await new Promise<void>((ok) => {
    server = app.listen(0, () => ok());
  });
  return { host, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, server };
}

const sites = [await start(HOST_SPEC), await start(HOST_45), await start(HOST_52)];
// One warm-up request per host: the 300 ms budget below is for a running server,
// not for the first request while the whole suite is loading modules.
await Promise.all(sites.map((s) => fetch(`${s.base}/`, { headers: { 'User-Agent': 'curl/8.5.0' } }).then((r) => r.text())));
afterAll(() =>
  Promise.all(sites.map((s) => new Promise<void>((ok) => s.server.close(() => ok())))),
);

interface Reply {
  status: number;
  type: string;
  body: string;
  ms: number;
}

async function get(site: Site, path: string, init: RequestInit = {}): Promise<Reply> {
  const started = performance.now();
  const res = await fetch(`${site.base}${path}`, { headers: CURL, ...init });
  const body = await res.text();
  return {
    status: res.status,
    type: res.headers.get('content-type') ?? '',
    body,
    ms: performance.now() - started,
  };
}

const rooms: Room[] = getRooms();
const exhibits: Exhibit[] = getExhibits();
const tour: TourEntry[] = getTour();

const screens: { name: string; path: string; status: number }[] = [
  { name: 'home', path: '/', status: 200 },
  { name: 'salles', path: '/salles', status: 200 },
  { name: 'visite', path: '/visite', status: 200 },
  { name: 'aide', path: '/aide', status: 200 },
  ...rooms.map((r) => ({ name: `salle ${r.id}`, path: `/salle/${r.id}`, status: 200 })),
  ...exhibits.map((e) => ({ name: `expo ${e.id}`, path: `/expo/${e.id}`, status: 200 })),
  ...[...ENQUETES.keys()].map((id) => ({ name: `enquête ${id}`, path: `/expo/${id}/enquete`, status: 200 })),
  { name: '404 page', path: '/ce/chemin/nexiste/pas', status: 404 },
  { name: '404 room', path: '/salle/nexiste-pas', status: 404 },
  { name: '404 exhibit', path: '/expo/nexiste-pas', status: 404 },
];

/** Whitespace-collapsed plain text, without the box frame characters. */
const squash = (text: string): string =>
  stripAnsi(text).replace(/[│╭╮╰╯─]/g, ' ').replace(/\s+/g, ' ');

describe.each(sites)('screens on a $host.length-character host', (site) => {
  for (const color of [true, false]) {
    const query = color ? '' : '?nocolor=1';

    describe(`colour ${color ? 'on' : 'off'}`, () => {
      it.each(screens)('$name is clean text of the right status', async ({ path, status }) => {
        const reply = await get(site, `${path}${query}`);
        expect(reply.status).toBe(status);
        expect(reply.type).toBe('text/plain; charset=utf-8');
        expect(problems(reply.body)).toEqual([]);
        expect(reply.body.includes('\u001b')).toBe(color);
        expect(reply.ms).toBeLessThan(300);
      });
    });
  }

  it('keeps every line that is not a complete curl command within 80 columns', async () => {
    let longCommands = 0;
    for (const { name, path } of screens) {
      const lines = stripAnsi((await get(site, path)).body).split('\n');
      for (const line of lines) {
        const width = stringWidth(line);
        if (isCommandLine(line)) {
          // A long command is alone on its line and printed whole, so it pastes.
          if (width > 80) longCommands += 1;
          continue;
        }
        const bareUrl = /^https?:\/\/\S+$/.test(line.trim()) && line.trim().length > 76;
        if (!bareUrl) expect(width, `${name}: ${line}`).toBeLessThanOrEqual(80);
      }
    }
    // The real host (52 characters) is the one that makes commands pass 80.
    if (site.host.length >= 52) expect(longCommands).toBeGreaterThan(10);
  });

  it('every command of every screen works exactly as printed', async () => {
    const printed = new Set<string>();
    for (const { path } of screens) {
      for (const command of commandsOf((await get(site, path)).body)) printed.add(command);
    }
    expect(printed.size).toBeGreaterThan(exhibits.length);
    // /registre belongs to the Vérificateur: skipped until it is on this branch.
    const registre = (await get(site, '/api/registre')).status === 200;
    for (const command of printed) {
      const { method, url, body } = parseCurl(command);
      expect(url.startsWith(site.host), command).toBe(true);
      if (!registre && new URL(url).pathname === '/registre') continue;
      const reply = await get(site, url.slice(site.host.length), {
        method,
        headers: {
          ...CURL,
          ...(body === null ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' }),
        },
        ...(body === null ? {} : { body }),
      });
      expect(reply.status, command).toBe(200);
      expect(reply.type, command).toMatch(/^text\/plain; charset=utf-8/);
    }
  });

  it('lets the whole tour be followed with footer commands alone', async () => {
    const first = tour[0];
    if (!first) throw new Error('empty tour');
    const visited: string[] = [];
    let path: string | null = `/expo/${first.id}`;
    while (path !== null && visited.length <= tour.length) {
      const reply = await get(site, path);
      expect(reply.status).toBe(200);
      visited.push(path.slice('/expo/'.length));
      const follow = commandsOf(reply.body).find((c) => {
        const text = stripAnsi(reply.body);
        const at = text.indexOf(c);
        const before = text.slice(0, at).split('\n').at(-2) ?? '';
        return /^ {2}(Où ça mène →|Salle suivante →)/.test(before);
      });
      path = follow ? new URL(parseCurl(follow).url).pathname : null;
    }
    expect(visited).toEqual(tour.map((t) => t.id));
  });

  it('shows the same content as the exhibit API', async () => {
    for (const e of exhibits) {
      const text = squash((await get(site, `/expo/${e.id}`)).body).toLowerCase();
      const wanted = [
        e.title.fr,
        String(e.year),
        STATUS_LABELS[e.status],
        ORIGIN_LABELS[e.origin],
        e.text.fr,
        ...e.sources.flatMap((s) => [s.url, s.label]),
        ...(e.witness ? [e.witness.transcript, e.witness.name] : []),
      ];
      for (const part of wanted) {
        expect(text, `${e.id}: ${part}`).toContain(part.replace(/\s+/g, ' ').toLowerCase());
      }
    }
  });

  it('lists the rooms like /api/rooms and the steps like /api/tour', async () => {
    const api = (await (await fetch(`${site.base}/api/rooms`)).json()) as RoomSummary[];
    const salles = squash((await get(site, '/salles')).body);
    let at = 0;
    for (const room of api) {
      const found = salles.indexOf(room.name, at);
      expect(found, room.name).toBeGreaterThanOrEqual(0);
      at = found;
    }
    const apiTour = (await (await fetch(`${site.base}/api/tour`)).json()) as TourEntry[];
    const visite = commandsOf((await get(site, '/visite')).body)
      .map((c) => new URL(parseCurl(c).url).pathname.replace('/expo/', ''))
      .slice(0, apiTour.length);
    expect(visite).toEqual(apiTour.map((t) => t.id));
  });

  it('tells the jury to try the enquête, on the real /aide', async () => {
    const id = ENQUETES.keys().next().value ?? '';
    const title = getExhibit(id)?.title.fr ?? '';
    expect(title).not.toBe('');
    const text = squash((await get(site, '/aide')).body);
    expect(text).toContain(`Essayez dans un navigateur : ${title} → Pourquoi ce statut ?`);
    expect(text).toContain(`${site.host}/expo/${id}/enquete`);
  });

  it('fades the memories of the future, with a cue that is not colour', async () => {
    for (const room of rooms) {
      const inRoom = exhibits.filter((e) => e.room === room.id);
      const colored = (await get(site, `/salle/${room.id}`)).body;
      const plain = stripAnsi(colored);
      for (const e of inRoom) {
        const row = plain.split('\n').find((l) => l.includes(e.title.fr)) ?? '';
        const future = e.year > 2026;
        expect(row.includes('○'), `${e.id} marker`).toBe(future);
        expect(row.includes('●'), `${e.id} marker`).toBe(!future);
        const faded = colored.split('\n').find((l) => l.includes(e.title.fr)) ?? '';
        expect(faded.includes('\u001b[2;90m'), `${e.id} faint`).toBe(future);
        expect(row).toContain(`[ ${STATUS_LABELS[e.status]} ]`);
      }
    }
  });

  it('puts the 2026 line before the first exhibit from 2026 on', async () => {
    for (const room of rooms) {
      const lines = stripAnsi((await get(site, `/salle/${room.id}`)).body).split('\n');
      const today = lines.findIndex((l) => l.includes("2026, aujourd'hui"));
      const inRoom = exhibits.filter((e) => e.room === room.id).sort((a, b) => a.year - b.year);
      const first = inRoom.find((e) => e.year >= 2026);
      expect(today >= 0, room.id).toBe(first !== undefined);
      if (first) {
        expect(lines[today + 1], room.id).toContain(first.title.fr);
      }
    }
  });
});

describe('browsers', () => {
  const [site] = sites;
  if (!site) throw new Error('no site');

  it('get the React app on the museum pages', async () => {
    const paths = ['/', '/salles', ...rooms.map((r) => `/salle/${r.id}`), ...exhibits.map((e) => `/expo/${e.id}`)];
    for (const path of paths) {
      const reply = await get(site, path, { headers: { Accept: BROWSER, 'User-Agent': 'Mozilla/5.0' } });
      expect(reply.body, path).toContain('<div id="root">');
    }
  });

  it('are redirected from /visite and /aide (the web has no such page yet)', async () => {
    const headers = { Accept: BROWSER, 'User-Agent': 'Mozilla/5.0' };
    const visite = await fetch(`${site.base}/visite`, { headers, redirect: 'manual' });
    expect(visite.status).toBe(302);
    expect(visite.headers.get('location')).toBe(`/expo/${tour[0]?.id}`);
    const aide = await fetch(`${site.base}/aide`, { headers, redirect: 'manual' });
    expect(aide.status).toBe(302);
    expect(aide.headers.get('location')).toBe('/');
  });

  it('can read any screen as text with ?format=texte', async () => {
    const reply = await get(site, '/salles?format=texte', { headers: { Accept: BROWSER } });
    expect(reply.type).toBe('text/plain; charset=utf-8');
  });
});

describe('unknown ids are never exhibits', () => {
  it('has no exhibit named like the 404 probes', () => {
    expect(getExhibit('nexiste-pas')).toBeUndefined();
  });
});

describe('the jury README', () => {
  const readme = readFileSync(join(import.meta.dirname, '../../../../README.md'), 'utf-8');
  const section = readme.split('## curl-moi ça')[1]?.split('\n## ')[0] ?? '';
  const commands = section
    .split('\n')
    .filter((l) => l.startsWith('curl '))
    .map((l) => l.split(/\s+#\s/)[0] ?? l);

  it('has a section with commands', () => {
    expect(commands.length).toBeGreaterThan(3);
  });

  it.each(sites)('runs every command as written ($host.length-character host)', async (site) => {
    const registre = (await get(site, '/api/registre')).status === 200;
    for (const line of commands) {
      const { method, url, body } = parseCurl(line.replace('-sL --max-time 10', '-s'));
      const path = new URL(url).pathname;
      if (!registre && path === '/registre') continue;
      const reply = await get(site, path, {
        method,
        headers: {
          ...CURL,
          ...(body === null ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' }),
        },
        ...(body === null ? {} : { body }),
      });
      expect(reply.status, line).toBe(200);
    }
  });
});
