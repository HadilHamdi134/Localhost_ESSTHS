// Plan B of docs/specs/single-source.md: the museum data exists twice (the
// server's apps/api/src/data.ts, the web's mockExhibits.ts + fr.ts). Until they
// are one, this test makes every difference between the copies fail, naming the
// exhibit and the field. It lives on the web side because the web tsconfig
// resolves both the web's extensionless imports and the API's `.js` ones;
// data.ts only has type imports, so no Node code is pulled in.
import type { Exhibit, Origin, Room, RoomId, Status } from '@app/shared';
import { describe, expect, it } from 'vitest';
import * as server from '../../../api/src/data.js';
import { fr } from '../i18n/fr';
import { mockExhibits } from './mockExhibits';
import { getRooms, getTour } from './museum';

/** Everything that must be the same in both copies. */
interface Copy {
  rooms: Room[];
  exhibits: Exhibit[];
  /** Exhibit ids, in tour order. */
  tour: string[];
  status: Record<Status, string>;
  origins: Record<Origin, string>;
  roomBlurb: Record<RoomId, string>;
}

const webCopy = (): Copy => ({
  rooms: structuredClone(getRooms()),
  exhibits: structuredClone(mockExhibits),
  tour: getTour().map((e) => e.id),
  status: structuredClone(fr.status),
  origins: structuredClone(fr.origins),
  roomBlurb: structuredClone(fr.roomBlurb),
});

const serverCopy = (): Copy => ({
  rooms: server.getRooms(),
  exhibits: server.getExhibits(),
  tour: server.getTour().map((e) => e.id),
  status: structuredClone(server.STATUS_LABELS),
  origins: structuredClone(server.ORIGIN_LABELS),
  roomBlurb: structuredClone(server.ROOM_BLURBS),
});

// ---- parity ---------------------------------------------------------------

const show = (value: unknown): string => JSON.stringify(value) ?? 'undefined';

/** « web=… · server=… », for a value that differs. */
function check(out: string[], path: string, web: unknown, srv: unknown): void {
  if (show(web) !== show(srv)) {
    out.push(`${path} differs (web vs server): web=${show(web)} · server=${show(srv)}`);
  }
}

/** Ids present in one list only, and the order when both have the same ids. */
function compareIds(out: string[], kind: string, web: string[], srv: string[]): string[] {
  for (const id of web.filter((i) => !srv.includes(i))) out.push(`${kind} only in web: ${id}`);
  for (const id of srv.filter((i) => !web.includes(i))) out.push(`${kind} only in server: ${id}`);
  const shared = web.filter((i) => srv.includes(i));
  if (show(shared) !== show(srv.filter((i) => web.includes(i)))) {
    out.push(`${kind} order differs (web vs server): web=${show(web)} · server=${show(srv)}`);
  }
  return shared;
}

function compareLabels(out: string[], kind: string, web: object, srv: object): void {
  const keys = (o: object): string[] => Object.keys(o);
  const shared = compareIds(out, kind, keys(web), keys(srv));
  for (const key of shared) {
    check(out, `${kind} ${key}`, (web as Record<string, string>)[key], (srv as Record<string, string>)[key]);
  }
}

/** Every difference between two copies; an empty list means identical. */
export function differences(web: Copy, srv: Copy): string[] {
  const out: string[] = [];

  const sharedRooms = compareIds(out, 'room', web.rooms.map((r) => r.id), srv.rooms.map((r) => r.id));
  for (const id of sharedRooms) {
    const w = web.rooms.find((r) => r.id === id);
    const s = srv.rooms.find((r) => r.id === id);
    check(out, `room ${id} · name`, w?.name, s?.name);
    check(out, `room ${id} · firstExhibit`, w?.firstExhibit, s?.firstExhibit);
  }

  const sharedExhibits = compareIds(
    out,
    'exhibit',
    web.exhibits.map((e) => e.id),
    srv.exhibits.map((e) => e.id),
  );
  for (const id of sharedExhibits) {
    const w = web.exhibits.find((e) => e.id === id);
    const s = srv.exhibits.find((e) => e.id === id);
    if (!w || !s) continue;
    const at = (field: string): string => `exhibit ${id} · ${field}`;
    check(out, at('year'), w.year, s.year);
    check(out, at('room'), w.room, s.room);
    check(out, at('previous'), w.previous, s.previous);
    check(out, at('next'), w.next, s.next);
    check(out, at('title.fr'), w.title.fr, s.title.fr);
    check(out, at('title.en'), w.title.en, s.title.en);
    check(out, at('text.fr'), w.text.fr, s.text.fr);
    check(out, at('text.en'), w.text.en, s.text.en);
    check(out, at('status'), w.status, s.status);
    check(out, at('origin'), w.origin, s.origin);
    check(out, at('sources.length'), w.sources.length, s.sources.length);
    for (let i = 0; i < Math.min(w.sources.length, s.sources.length); i++) {
      for (const field of ['label', 'url', 'date', 'kind'] as const) {
        check(out, at(`sources[${i}].${field}`), w.sources[i]?.[field], s.sources[i]?.[field]);
      }
    }
  }

  compareLabels(out, 'status label', web.status, srv.status);
  compareLabels(out, 'origin label', web.origins, srv.origins);
  compareLabels(out, 'room blurb', web.roomBlurb, srv.roomBlurb);
  check(out, 'tour order (ids)', web.tour, srv.tour);
  return out;
}

// ---- chains ---------------------------------------------------------------

/** Problems with the rooms, the previous/next chains and the tour of ONE copy. */
export function checkChains(copy: Pick<Copy, 'rooms' | 'exhibits' | 'tour'>): string[] {
  const { rooms, exhibits, tour } = copy;
  const out: string[] = [];
  const roomIds = new Set(rooms.map((r) => r.id));
  const byId = new Map(exhibits.map((e) => [e.id, e]));

  for (const e of exhibits) {
    if (!roomIds.has(e.room)) out.push(`exhibit ${e.id} · room "${e.room}" does not exist`);
    for (const [field, target] of [['previous', e.previous], ['next', e.next]] as const) {
      if (target === null) continue;
      const other = byId.get(target);
      if (!other) {
        out.push(`exhibit ${e.id} · ${field} "${target}" does not exist`);
        continue;
      }
      if (other.room !== e.room) {
        out.push(`exhibit ${e.id} · ${field} "${target}" is in another room (${other.room}, not ${e.room})`);
      }
      const back = field === 'next' ? other.previous : other.next;
      if (back !== e.id) {
        out.push(
          `exhibit ${e.id} · ${field} "${target}" is not symmetric (${target}.${field === 'next' ? 'previous' : 'next'} is ${show(back)})`,
        );
      }
    }
  }

  for (const room of rooms) {
    const inRoom = exhibits.filter((e) => e.room === room.id).map((e) => e.id);
    const first = byId.get(room.firstExhibit);
    if (!first) {
      out.push(`room ${room.id} · firstExhibit "${room.firstExhibit}" does not exist`);
      continue;
    }
    if (first.room !== room.id) out.push(`room ${room.id} · firstExhibit "${first.id}" is in room ${first.room}`);
    if (first.previous !== null) out.push(`room ${room.id} · firstExhibit "${first.id}" has a previous (${first.previous})`);
    const seen: string[] = [];
    for (let current: Exhibit | undefined = first; current; current = current.next ? byId.get(current.next) : undefined) {
      if (seen.includes(current.id)) {
        out.push(`room ${room.id} · the chain loops back to "${current.id}"`);
        break;
      }
      seen.push(current.id);
    }
    for (const id of inRoom.filter((i) => !seen.includes(i))) {
      out.push(`room ${room.id} · the chain from "${first.id}" never reaches "${id}"`);
    }
  }

  for (const e of exhibits) {
    const times = tour.filter((id) => id === e.id).length;
    if (times !== 1) out.push(`exhibit ${e.id} · appears ${times} times in the tour, expected exactly once`);
  }
  for (const id of tour.filter((i) => !byId.has(i))) out.push(`tour · "${id}" is not an exhibit`);
  return out;
}

// ---- pinned ids -----------------------------------------------------------

const PINNED_ROOMS: Record<string, string> = {
  numerique: 'Bug dans la matrice (archives-2047)',
};
const PINNED_EXHIBITS: Record<string, string> = {
  'interface-invisible': 'Bug dans la matrice (temoin-2019)',
  'le-prompt': 'Bug dans la matrice (witness date)',
  'regard-webb': 'Data Detective',
};

export function checkPinned(copy: Pick<Copy, 'rooms' | 'exhibits'>): string[] {
  const out: string[] = [];
  for (const [id, why] of Object.entries(PINNED_ROOMS)) {
    if (!copy.rooms.some((r) => r.id === id)) out.push(`room ${id} is pinned by ${why}`);
  }
  for (const [id, why] of Object.entries(PINNED_EXHIBITS)) {
    if (!copy.exhibits.some((e) => e.id === id)) out.push(`${id} is pinned by ${why}`);
  }
  return out;
}

const NASA = 'https://science.nasa.gov/mission/webb/';

// ---- the guard on today's data -------------------------------------------

describe('museum data: the web copy and the server copy', () => {
  it('are identical (rooms, exhibits, labels, blurbs, tour order)', () => {
    expect(differences(webCopy(), serverCopy())).toEqual([]);
  });

  it.each([
    ['web', webCopy],
    ['server', serverCopy],
  ])('have sound chains in the %s copy', (_name, copy) => {
    expect(checkChains(copy())).toEqual([]);
  });

  it.each([
    ['web', webCopy],
    ['server', serverCopy],
  ])('keep the pinned ids in the %s copy', (_name, copy) => {
    expect(checkPinned(copy())).toEqual([]);
  });

  it.each([
    ['web', webCopy],
    ['server', serverCopy],
  ])('have the NASA source on regard-webb in the %s copy (Data Detective)', (_name, copy) => {
    const sources = copy().exhibits.find((e) => e.id === 'regard-webb')?.sources ?? [];
    expect(sources.map((s) => s.url)).toContain(NASA);
    expect(sources).toHaveLength(2);
  });

  it('holds the whole museum, not an empty list that would pass', () => {
    const copy = serverCopy();
    expect(copy.rooms.length).toBeGreaterThanOrEqual(5);
    expect(copy.exhibits.length).toBeGreaterThanOrEqual(9);
    expect(copy.tour).toHaveLength(copy.exhibits.length);
  });
});

// ---- the guard itself: it must fail, and say where ------------------------

describe('the guard fails loudly', () => {
  // Edits a CLONE of the server copy, so these checks hold whatever the web copy is.
  const edit = (change: (c: Copy) => void): Copy => {
    const c = serverCopy();
    change(c);
    return c;
  };
  const exhibit = (c: Copy, id: string): Exhibit => {
    const found = c.exhibits.find((e) => e.id === id);
    if (!found) throw new Error(`no exhibit ${id}`);
    return found;
  };

  it('names the exhibit and the field when one source URL differs in one copy', () => {
    const changed = edit((c) => {
      const source = exhibit(c, 'regard-webb').sources[1];
      if (source) source.url = 'https://example.org/changed';
    });
    const found = differences(changed, serverCopy());
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('exhibit regard-webb · sources[1].url differs (web vs server)');
    expect(found[0]).toContain('https://example.org/changed');
    expect(found[0]).toContain(NASA);
  });

  it.each([
    ['title.en', (e: Exhibit) => (e.title.en = 'Changed')],
    ['text.fr', (e: Exhibit) => (e.text.fr = `${e.text.fr}.`)],
    ['year', (e: Exhibit) => (e.year += 1)],
    ['status', (e: Exhibit) => (e.status = 'fictional')],
    ['origin', (e: Exhibit) => (e.origin = 'collectif')],
    ['sources[0].date', (e: Exhibit) => { const s = e.sources[0]; if (s) s.date = '2000-01-01'; }],
    ['sources[0].kind', (e: Exhibit) => { const s = e.sources[0]; if (s) s.kind = 'autre'; }],
    ['sources[0].label', (e: Exhibit) => { const s = e.sources[0]; if (s) s.label = 'Autre'; }],
    ['sources.length', (e: Exhibit) => e.sources.pop()],
    ['next', (e: Exhibit) => (e.next = 'autre-oeuvre')],
  ])('names the field %s', (field, change) => {
    const found = differences(edit((c) => change(exhibit(c, 'regard-webb'))), serverCopy());
    expect(found.some((m) => m.startsWith(`exhibit regard-webb · ${field} differs (web vs server)`)), field).toBe(true);
  });

  it('lists a missing and an extra exhibit by name', () => {
    const missing = differences(edit((c) => (c.exhibits = c.exhibits.filter((e) => e.id !== 'le-prompt'))), serverCopy());
    expect(missing).toContain('exhibit only in server: le-prompt');
    const extra = differences(
      edit((c) => c.exhibits.push({ ...exhibit(c, 'le-prompt'), id: 'nouvelle-oeuvre' })),
      serverCopy(),
    );
    expect(extra).toContain('exhibit only in web: nouvelle-oeuvre');
  });

  it('names a room, a label, a blurb and the tour order', () => {
    const rooms = differences(edit((c) => { const r = c.rooms[0]; if (r) r.name = 'Autre'; }), serverCopy());
    expect(rooms[0]).toContain('room numerique · name differs (web vs server)');
    expect(differences(edit((c) => (c.status.documented = 'Prouvé')), serverCopy())[0]).toContain('status label documented differs');
    expect(differences(edit((c) => (c.origins.equipe = 'autre')), serverCopy())[0]).toContain('origin label equipe differs');
    expect(differences(edit((c) => (c.roomBlurb.espace = 'autre')), serverCopy())[0]).toContain('room blurb espace differs');
    expect(differences(edit((c) => c.tour.reverse()), serverCopy())[0]).toContain('tour order (ids) differs (web vs server)');
    expect(differences(edit((c) => (c.rooms = c.rooms.slice(1))), serverCopy())).toContain('room only in server: numerique');
  });

  describe('chains', () => {
    const issues = (change: (c: Copy) => void): string[] => checkChains(edit(change));

    it('catches a wrong next, a link to another room, an asymmetric link', () => {
      expect(issues((c) => (exhibit(c, 'le-nuage').next = 'nexiste-pas')).join('\n')).toContain('exhibit le-nuage · next "nexiste-pas" does not exist');
      expect(issues((c) => (exhibit(c, 'le-nuage').next = 'regard-webb')).join('\n')).toContain('is in another room');
      expect(issues((c) => (exhibit(c, 'attention').previous = null)).join('\n')).toContain('exhibit le-nuage · next "attention" is not symmetric');
    });

    it('catches a loop, a chain that stops early, a bad first exhibit and a bad room', () => {
      const loop = issues((c) => {
        exhibit(c, 'memoire-partagee').next = 'attention';
      });
      expect(loop.join('\n')).toContain('the chain loops back to "attention"');
      const cut = issues((c) => (exhibit(c, 'attention').next = null));
      expect(cut.join('\n')).toContain('never reaches "le-prompt"');
      expect(issues((c) => { const r = c.rooms[0]; if (r) r.firstExhibit = 'attention'; }).join('\n')).toContain('has a previous');
      expect(issues((c) => (exhibit(c, 'le-nuage').room = 'inconnue' as RoomId)).join('\n')).toContain('room "inconnue" does not exist');
    });

    it('catches an exhibit missing from the tour, or twice in it', () => {
      expect(issues((c) => (c.tour = c.tour.filter((id) => id !== 'le-prompt'))).join('\n')).toContain('le-prompt · appears 0 times');
      expect(issues((c) => c.tour.push('le-prompt')).join('\n')).toContain('le-prompt · appears 2 times');
      expect(issues((c) => c.tour.push('fantome')).join('\n')).toContain('tour · "fantome" is not an exhibit');
    });
  });

  it('says why a pinned id matters', () => {
    const without = (id: string) => (c: Copy) => {
      c.exhibits = c.exhibits.filter((e) => e.id !== id);
    };
    expect(checkPinned(edit(without('interface-invisible')))).toEqual([
      'interface-invisible is pinned by Bug dans la matrice (temoin-2019)',
    ]);
    expect(checkPinned(edit(without('regard-webb')))).toEqual(['regard-webb is pinned by Data Detective']);
    expect(checkPinned(edit((c) => (c.rooms = c.rooms.filter((r) => r.id !== 'numerique'))))).toEqual([
      'room numerique is pinned by Bug dans la matrice (archives-2047)',
    ]);
  });
});
