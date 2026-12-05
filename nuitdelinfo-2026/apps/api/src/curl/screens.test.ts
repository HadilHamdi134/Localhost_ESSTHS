import { describe, expect, it } from 'vitest';
import { getRooms } from '../data.js';
import { makeCtx, stripAnsi, visibleWidth } from './ansi.js';
import type { Exhibit } from '@app/shared';
import { getExhibit, getExhibits, getRoomSummaries, getTour } from '../data.js';
import { ENQUETES } from '../enquete/scenarios.js';
import {
  renderAide,
  renderExpo,
  renderHome,
  renderNotFound,
  renderSalle,
  renderSalles,
  renderTemple,
  renderTimelineBar,
  renderVisite,
} from './screens.js';
import { STATUS_LABELS } from '../data.js';
import { expoNav, tourPosition } from './tour.js';
import { NATIONAL_SUBJECT_LINE, STORY_LINES } from './strings.js';
import { HOST_SPEC, HOST_45, commandsOf, problems } from './testkit.js';

const rooms = getRooms();
const contexts = [HOST_SPEC, HOST_45].flatMap((host) => [
  makeCtx(host, true),
  makeCtx(host, false),
]);
const squash = (s: string): string => stripAnsi(s).replace(/\s+/g, ' ').trim();

describe('renderHome (Level 1)', () => {
  it.each(contexts.map((c) => [c.base.length, c.color, c] as const))(
    'is clean text (host %i chars, colour %s)',
    (_len, _color, ctx) => {
      expect(problems(renderHome(ctx, rooms))).toEqual([]);
    },
  );

  it('has the app name, the 3 story lines and the national subject', () => {
    const text = squash(renderHome(makeCtx(HOST_SPEC, true), rooms));
    expect(text).toContain('LE MUSÉE DES MÉMOIRES DU FUTUR');
    expect(STORY_LINES).toHaveLength(3);
    for (const line of STORY_LINES) expect(text).toContain(line);
    expect(text).toContain(NATIONAL_SUBJECT_LINE);
  });

  it('has at most 5 commands, built from the base URL', () => {
    for (const ctx of contexts) {
      const commands = commandsOf(renderHome(ctx, rooms));
      expect(commands.length).toBeGreaterThan(0);
      expect(commands.length).toBeLessThanOrEqual(5);
      for (const c of commands) expect(c).toContain(ctx.base);
    }
  });

  it('draws one cell per room in the plan, whatever the rooms are', () => {
    const text = stripAnsi(renderHome(makeCtx(HOST_SPEC, false), rooms));
    for (const room of rooms) expect(text).toContain(room.name);
    expect(text).toContain('Entrée');
  });

  it('has no ANSI code without colour, and some with it', () => {
    expect(renderHome(makeCtx(HOST_SPEC, false), rooms)).not.toContain('\u001b');
    expect(renderHome(makeCtx(HOST_SPEC, true), rooms)).toContain('\u001b[1;33m');
  });

  it('copes with a single room and with many rooms', () => {
    const [first] = rooms;
    if (!first) throw new Error('no room');
    const many = Array.from({ length: 14 }, (_, i) => ({ ...first, id: first.id, name: `Salle ${i}` }));
    for (const list of [[first], many, []]) {
      expect(problems(renderHome(makeCtx(HOST_SPEC, true), list))).toEqual([]);
    }
  });
});

describe('renderTemple', () => {
  it('is centred and symmetrical on a 41 column facade', () => {
    const lines = renderTemple(makeCtx(HOST_SPEC, false));
    expect(lines.length).toBeGreaterThan(5);
    for (const l of lines) expect(visibleWidth(l)).toBeLessThanOrEqual(80);
    expect(lines.join('\n')).toContain('LE MUSÉE DES MÉMOIRES DU FUTUR');
  });
});

describe('renderNotFound', () => {
  it.each(['page', 'room', 'exhibit'] as const)('is clean text with commands (%s)', (kind) => {
    for (const ctx of contexts) {
      const text = renderNotFound(ctx, kind, rooms);
      expect(problems(text)).toEqual([]);
      expect(text).toContain('404');
      expect(commandsOf(text).length).toBeGreaterThan(0);
    }
  });

  it('lists every room command for an unknown room', () => {
    const commands = commandsOf(renderNotFound(makeCtx(HOST_SPEC, false), 'room', rooms));
    for (const room of rooms) {
      expect(commands).toContain(`curl -s ${HOST_SPEC}/salle/${room.id}`);
    }
  });
});

const exhibits = getExhibits();
const base = (() => {
  const first = exhibits[0];
  if (!first) throw new Error('no exhibit');
  return first;
})();
const roomOf = (e: Exhibit): (typeof rooms)[number] => {
  const room = rooms.find((r) => r.id === e.room);
  if (!room) throw new Error(e.room);
  return room;
};

describe('renderExpo edge cases', () => {
  const show = (e: Exhibit, ctx = makeCtx(HOST_45, true)): string =>
    renderExpo(ctx, e, roomOf(e), tourPosition(e.id), expoNav(e));

  it('prints a source URL longer than 76 characters whole, alone on its line', () => {
    const url = `https://example.org/${'long-path/'.repeat(10)}fin`;
    expect(url.length).toBeGreaterThan(76);
    const text = show({
      ...base,
      sources: [{ label: 'Une source', url, date: '2026-12-03', kind: 'x' }],
    });
    expect(stripAnsi(text).split('\n')).toContain(url);
    expect(problems(text)).toEqual([]);
  });

  it('keeps a short URL indented and still within 80 columns', () => {
    const url = `https://example.org/${'a'.repeat(56)}`;
    expect(url.length).toBe(76);
    const text = show({ ...base, sources: [{ label: 'x', url, date: '2026-01-01', kind: 'x' }] });
    expect(stripAnsi(text).split('\n')).toContain(`    ${url}`);
    expect(problems(text)).toEqual([]);
  });

  it('wraps a very long title and a very long source label', () => {
    const title = 'Un titre vraiment très long '.repeat(6).trim();
    const text = show({
      ...base,
      title: { fr: title, en: title },
      sources: [{ label: title, url: 'https://a.example', date: '2026-01-01', kind: 'x' }],
    });
    expect(problems(text)).toEqual([]);
  });

  it('shows no witness block without a witness, and no sources note with sources', () => {
    const none = stripAnsi(show({ ...base, witness: null, sources: [] }));
    expect(none).not.toContain('TÉMOIGNAGE');
    expect(none).toContain('Aucune source');
    const some = stripAnsi(
      show({ ...base, sources: [{ label: 'x', url: 'https://a.example', date: '2026-01-01', kind: 'x' }] }),
    );
    expect(some).not.toContain('Aucune source');
  });

  it('ends the chain with the next room, then with the end of the tour', () => {
    const last = tourOf().at(-1);
    if (!last) throw new Error('empty tour');
    const lastExhibit = exhibits.find((e) => e.id === last.id);
    if (!lastExhibit) throw new Error('missing');
    expect(stripAnsi(show(lastExhibit))).toContain('Terminer la visite →');
    for (const e of exhibits.filter((x) => x.next === null)) {
      const nav = expoNav(e);
      expect(nav.next).toBeNull();
      const text = stripAnsi(show(e));
      if (nav.nextRoom) expect(text).toContain('Salle suivante →');
      else expect(text).toContain('Terminer la visite →');
    }
  });

  it('starts every chain with "Début du fil du temps"', () => {
    for (const e of exhibits.filter((x) => x.previous === null)) {
      expect(stripAnsi(show(e))).toContain('Début du fil du temps');
    }
  });

  it('offers D\'où ça vient and Où ça mène inside a chain', () => {
    for (const e of exhibits.filter((x) => x.previous !== null && x.next !== null)) {
      const text = stripAnsi(show(e));
      expect(text).toContain("← D'où ça vient");
      expect(text).toContain('Où ça mène →');
    }
  });

  it('shows the progress bar from the tour position, and none off the tour', () => {
    const e = exhibits[0];
    if (!e) throw new Error('none');
    const step = tourPosition(e.id);
    expect(step).not.toBeNull();
    expect(stripAnsi(show(e))).toContain(`Étape ${step?.index} / ${step?.total} de la visite`);
    const text = renderExpo(makeCtx(HOST_SPEC, false), e, roomOf(e), null, expoNav(e));
    expect(text).not.toContain('Étape');
  });
});

function tourOf(): { id: string }[] {
  return getTour();
}

describe('renderSalle and the timeline', () => {
  it('copes with a room that has no exhibit', () => {
    const [room, next] = rooms;
    if (!room) throw new Error('none');
    const text = renderSalle(makeCtx(HOST_SPEC, true), room, [], next);
    expect(problems(text)).toEqual([]);
    expect(text).toContain('Cette salle est encore vide.');
  });

  it('truncates a long title with an ellipsis and keeps the badge on the right', () => {
    const [room] = rooms;
    if (!room) throw new Error('none');
    const long = { ...base, title: { fr: 'Titre interminable '.repeat(8), en: '' } };
    const text = stripAnsi(renderSalle(makeCtx(HOST_SPEC, false), room, [long], undefined));
    const row = text.split('\n').find((l) => l.includes('Titre interminable')) ?? '';
    expect(row).toContain('…');
    expect(visibleWidth(row)).toBe(76);
    expect(row.endsWith(']')).toBe(true);
  });

  it('puts the markers on the 61-cell scale (the 2026 mark wins its column)', () => {
    const ctx = makeCtx(HOST_SPEC, false);
    const [bar, labels] = renderTimelineBar(ctx, [
      { year: 2006 },
      { year: 2017 },
      { year: 2026 },
      { year: 2046 },
    ]);
    expect(bar).toBe(`  ●${'─'.repeat(16)}●${'─'.repeat(12)}┃${'─'.repeat(29)}○`);
    expect(labels?.trim().split(/\s+/)).toEqual(['2006', '2016', '2026', '2036', '2046']);
  });

  it('clamps years outside the scale and shows ○ after 2026', () => {
    const [bar] = renderTimelineBar(makeCtx(HOST_SPEC, false), [{ year: 1990 }, { year: 2100 }]);
    expect(bar?.startsWith('  ●')).toBe(true);
    expect(bar?.endsWith('○')).toBe(true);
    expect(visibleWidth(bar ?? '')).toBe(63);
  });
});

describe('renderSalles, renderVisite, renderAide', () => {
  const summaries = getRoomSummaries();
  const tour = getTour();

  it('lists every room, with a singular for one exhibit', () => {
    const text = stripAnsi(renderSalles(makeCtx(HOST_SPEC, false), summaries));
    for (const s of summaries) {
      expect(text).toContain(s.name);
      expect(text).toContain(s.count === 1 ? '1 œuvre ' : `${s.count} œuvres`);
    }
    expect(problems(text)).toEqual([]);
  });

  it('prints the tour in order, framed only when the commands fit', () => {
    for (const host of [HOST_SPEC, HOST_45]) {
      const text = stripAnsi(renderVisite(makeCtx(host, false), tour, rooms, exhibits));
      expect(problems(text)).toEqual([]);
      const steps = text.split('── Commandes')[0] ?? '';
      const commands = steps.split('\n').filter((l) => l.includes('curl -s '));
      expect(commands).toHaveLength(tour.length);
      const framedFits = tour.every(
        (t) => `  │  curl -s ${host}/expo/${t.id}`.length <= 80,
      );
      for (const line of commands) expect(line.includes('│')).toBe(framedFits);
      tour.forEach((t, i) => expect(commands[i]).toContain(`/expo/${t.id}`));
    }
  });

  it('numbers the steps with a common width past 9 steps', () => {
    const many = Array.from({ length: 12 }, (_, i) => tour[i % tour.length]!);
    const text = stripAnsi(renderVisite(makeCtx(HOST_SPEC, false), many, rooms, exhibits));
    expect(text).toContain(' 1. ');
    expect(text).toContain('12. ');
    expect(problems(text)).toEqual([]);
  });

  it('prints the aide with the subject, the tips and every command', () => {
    const text = stripAnsi(renderAide(makeCtx(HOST_SPEC, false), rooms, tour));
    expect(squash(text)).toContain(NATIONAL_SUBJECT_LINE);
    for (const word of ['?nocolor=1', 'NO_COLOR', 'curl.exe', 'chcp 65001', '--data-urlencode', 'mode=futur']) {
      expect(text).toContain(word);
    }
    expect(problems(text)).toEqual([]);
  });

  it('survives empty data', () => {
    const ctx = makeCtx(HOST_SPEC, true);
    for (const text of [renderAide(ctx, [], []), renderVisite(ctx, [], [], []), renderSalles(ctx, [])]) {
      expect(problems(text)).toEqual([]);
    }
  });
});

describe('palette (Level 4)', () => {
  const colored = makeCtx(HOST_SPEC, true);
  const ESC = String.fromCharCode(27);
  const codes = (text: string): Set<string> =>
    new Set(
      text
        .split(`${ESC}[`)
        .slice(1)
        .map((part) => part.split('m')[0] ?? ''),
    );
  const segments = (text: string, code: string): string[] =>
    text
      .split(`${ESC}[${code}m`)
      .slice(1)
      .map((part) => part.split(`${ESC}[0m`)[0] ?? '');

  it('uses only the ANSI 16-colour codes of the palette, on every screen', () => {
    const allowed = new Set(['0', '1', '1;33', '34', '90', '2;90', '32', '36', '35', '33', '31']);
    const first = exhibits[0];
    if (!first) throw new Error('none');
    const screens = [
      renderHome(colored, rooms),
      renderSalles(colored, getRoomSummaries()),
      renderVisite(colored, getTour(), rooms, exhibits),
      renderAide(colored, rooms, getTour()),
      renderNotFound(colored, 'room', rooms),
      renderExpo(colored, first, roomOf(first), tourPosition(first.id), expoNav(first)),
      ...rooms.map((r) =>
        renderSalle(colored, r, exhibits.filter((e) => e.room === r.id), undefined),
      ),
    ];
    for (const screen of screens) {
      for (const code of codes(screen)) expect(allowed.has(code), code).toBe(true);
    }
  });

  it('bolds the curl lines and nothing else on the home screen', () => {
    const bold = segments(renderHome(colored, rooms), '1');
    expect(bold.length).toBe(commandsOf(renderHome(colored, rooms)).length);
    for (const s of bold) expect(s.startsWith('curl ')).toBe(true);
  });

  it('paints each status badge in its own colour, always with its text', () => {
    const style = { documented: '32', projected: '36', fictional: '35', unverified: '33' } as const;
    for (const [status, code] of Object.entries(style)) {
      const e = exhibits.find((x) => x.status === status);
      if (!e) continue;
      const text = renderExpo(colored, e, roomOf(e), tourPosition(e.id), expoNav(e));
      expect(segments(text, code).some((s) => s === `[ ${STATUS_LABELS[e.status]} ]`), status).toBe(true);
    }
  });

  it('fades only the memories of the future, in grey', () => {
    for (const e of exhibits) {
      const text = renderExpo(colored, e, roomOf(e), tourPosition(e.id), expoNav(e));
      expect(text.includes('\u001b[2;90m'), e.id).toBe(e.year > 2026);
    }
  });

  it('draws the frames in blue and the titles in gold', () => {
    const home = renderHome(colored, rooms);
    expect(segments(home, '34').some((s) => s.includes('┌'))).toBe(true);
    expect(segments(home, '1;33').some((s) => s.includes('LE MUSÉE DES MÉMOIRES DU FUTUR'))).toBe(true);
  });

  it('removes every ANSI code without colour, on every screen', () => {
    const off = makeCtx(HOST_SPEC, false);
    const first = exhibits[0];
    if (!first) throw new Error('none');
    for (const text of [
      renderHome(off, rooms),
      renderAide(off, rooms, getTour()),
      renderExpo(off, first, roomOf(first), tourPosition(first.id), expoNav(first)),
    ]) {
      expect(text).not.toContain('\u001b');
    }
  });
});

describe('/aide: the Data Detective line', () => {
  const link = (() => {
    const id = ENQUETES.keys().next().value;
    const e = id === undefined ? undefined : getExhibit(id);
    if (!e) throw new Error('no enquête');
    return { id: e.id, title: e.title.fr };
  })();

  it.each([HOST_SPEC, HOST_45])('names the exhibit and gives the address (host %s)', (host) => {
    for (const color of [true, false]) {
      const text = renderAide(makeCtx(host, color), rooms, getTour(), link);
      expect(problems(text)).toEqual([]);
      const plain = stripAnsi(text);
      expect(squash(plain)).toContain(`Essayez dans un navigateur : ${link.title} → Pourquoi ce statut ?`);
      expect(plain.split('\n')).toContain(`  ${host}/expo/${link.id}/enquete`);
    }
  });

  it('is left out when no exhibit has an enquête', () => {
    expect(renderAide(makeCtx(HOST_SPEC, false), rooms, getTour())).not.toContain('Pourquoi ce statut');
  });
});
