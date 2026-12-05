import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Exhibit, Room, RoomSummary, TourEntry } from '@app/shared';
import { createApp } from './app.js';
import {
  ORIGIN_LABELS,
  ROOM_BLURBS,
  STATUS_LABELS,
  getEphemeral,
  getExhibit,
  getExhibits,
  getRoomSummaries,
  getRooms,
  getTour,
} from './data.js';
import { registerMuseumRoutes } from './museum-routes.js';

describe('museum data', () => {
  const exhibits = getExhibits();
  const rooms = getRooms();
  const ids = exhibits.map((e) => e.id);

  it('has unique exhibit ids and rooms', () => {
    expect(exhibits.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    const roomIds = rooms.map((r) => r.id);
    expect(new Set(roomIds).size).toBe(roomIds.length);
  });

  it('points every previous and next to an existing exhibit', () => {
    for (const e of exhibits) {
      for (const link of [e.previous, e.next]) {
        if (link !== null) expect(ids, `${e.id} -> ${link}`).toContain(link);
      }
    }
  });

  it('mirrors previous and next, inside one room', () => {
    for (const e of exhibits) {
      if (e.next !== null) {
        const next = getExhibit(e.next);
        expect(next?.previous, `${e.id} -> ${e.next}`).toBe(e.id);
        expect(next?.room).toBe(e.room);
      }
      if (e.previous !== null) {
        const previous = getExhibit(e.previous);
        expect(previous?.next, `${e.previous} <- ${e.id}`).toBe(e.id);
      }
    }
  });

  it('gives every room an existing first exhibit with no previous', () => {
    for (const room of rooms) {
      const first = getExhibit(room.firstExhibit);
      expect(first, room.id).toBeDefined();
      expect(first?.room).toBe(room.id);
      expect(first?.previous).toBeNull();
    }
  });

  it('puts every exhibit in a known room', () => {
    for (const e of exhibits) expect(rooms.map((r) => r.id)).toContain(e.room);
  });

  it('has a label for every status, origin and room', () => {
    for (const e of exhibits) {
      expect(STATUS_LABELS[e.status], e.id).toBeTruthy();
      expect(ORIGIN_LABELS[e.origin], e.id).toBeTruthy();
    }
    for (const room of rooms) expect(ROOM_BLURBS[room.id], room.id).toBeTruthy();
  });

  it('builds a tour with every exhibit exactly once, rooms in order', () => {
    const tour = getTour();
    expect(tour.map((t) => t.id).sort()).toEqual([...ids].sort());
    const roomOrder = rooms.map((r) => r.id);
    const tourRooms = tour.map((t) => t.room);
    const positions = tourRooms.map((r) => roomOrder.indexOf(r));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    for (const entry of tour) {
      const e = getExhibit(entry.id);
      expect(entry.room).toBe(e?.room);
      expect(entry.year).toBe(e?.year);
    }
  });

  it('follows each room chain in the tour', () => {
    const tour = getTour();
    for (const room of rooms) {
      const chain: string[] = [];
      for (let e = getExhibit(room.firstExhibit); e; e = e.next ? getExhibit(e.next) : undefined) {
        chain.push(e.id);
      }
      const inTour = tour.filter((t) => t.room === room.id).map((t) => t.id);
      expect(inTour, room.id).toEqual(chain);
    }
  });

  it('summarises each room from its exhibits', () => {
    const summaries = getRoomSummaries();
    expect(summaries.map((s) => s.id)).toEqual(rooms.map((r) => r.id));
    for (const s of summaries) {
      const years = exhibits.filter((e) => e.room === s.id).map((e) => e.year);
      expect(s.count).toBe(years.length);
      expect(s.firstYear).toBe(Math.min(...years));
      expect(s.lastYear).toBe(Math.max(...years));
    }
  });

  it('lists the ephemeral exhibits (hasard heureux) oldest first', () => {
    const ephemeral = getEphemeral();
    expect(ephemeral.map((e) => e.id).sort()).toEqual(
      exhibits.filter((e) => e.origin === 'hasard-heureux').map((e) => e.id).sort(),
    );
    const years = ephemeral.map((e) => e.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
  });

  it('returns copies so callers cannot mutate the source', () => {
    const first = getExhibits()[0];
    if (!first) throw new Error('no exhibit');
    first.year = -1;
    getRooms()[0]!.name = 'changed';
    expect(getExhibit(first.id)?.year).not.toBe(-1);
    expect(getRooms()[0]?.name).not.toBe('changed');
    expect(getExhibit('does-not-exist')).toBeUndefined();
  });
});

describe('museum routes', () => {
  let server: Server;
  let base: string;

  beforeAll(async () => {
    const app = createApp({ webDist: '', routes: registerMuseumRoutes });
    await new Promise<void>((ok) => {
      server = app.listen(0, () => ok());
    });
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => new Promise<void>((ok) => server.close(() => ok())));

  it('GET /api/rooms returns the rooms', async () => {
    const res = await fetch(`${base}/api/rooms`);
    expect(res.status).toBe(200);
    expect((await res.json()) as Room[]).toEqual(getRooms());
  });

  it('GET /api/exhibits returns the exhibits', async () => {
    const res = await fetch(`${base}/api/exhibits`);
    expect(res.status).toBe(200);
    expect((await res.json()) as Exhibit[]).toEqual(getExhibits());
  });

  it('GET /api/exhibits/:id returns each exhibit', async () => {
    for (const e of getExhibits()) {
      const res = await fetch(`${base}/api/exhibits/${e.id}`);
      expect(res.status, e.id).toBe(200);
      expect((await res.json()) as Exhibit).toEqual(e);
    }
  });

  it('GET /api/exhibits/:id answers a JSON 404 for an unknown id', async () => {
    const res = await fetch(`${base}/api/exhibits/does-not-exist`);
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
    expect(await res.json()).toEqual({ error: 'Not found' });
  });

  it('GET /api/tour returns the ordered tour', async () => {
    const res = await fetch(`${base}/api/tour`);
    expect(res.status).toBe(200);
    expect((await res.json()) as TourEntry[]).toEqual(getTour());
  });

  it('exposes room summaries in the same shape as the web', () => {
    const summary: RoomSummary | undefined = getRoomSummaries()[0];
    expect(summary).toMatchObject({ id: expect.any(String), count: expect.any(Number) });
  });
});
