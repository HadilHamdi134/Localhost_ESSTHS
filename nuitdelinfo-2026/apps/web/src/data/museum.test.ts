import { describe, expect, it } from 'vitest';
import {
  getEphemeralExhibits,
  getExhibit,
  getNextRoom,
  getRoom,
  getRoomExhibits,
  getRoomSummary,
  getRooms,
  getTour,
  getTourStep,
} from './museum';

const allExhibits = () => getRooms().flatMap((room) => getRoomExhibits(room.id));

describe('chains', () => {
  it('every next/previous points to an existing exhibit of the same room', () => {
    for (const exhibit of allExhibits()) {
      for (const linkedId of [exhibit.previous, exhibit.next]) {
        if (linkedId === null) continue;
        const linked = getExhibit(linkedId);
        expect(linked, `${exhibit.id} -> ${linkedId}`).toBeDefined();
        expect(linked?.room).toBe(exhibit.room);
      }
    }
  });

  it('next and previous mirror each other and years increase along a chain', () => {
    for (const exhibit of allExhibits()) {
      if (exhibit.next) {
        const next = getExhibit(exhibit.next)!;
        expect(next.previous).toBe(exhibit.id);
        expect(next.year).toBeGreaterThan(exhibit.year);
      }
      if (exhibit.previous) {
        expect(getExhibit(exhibit.previous)?.next).toBe(exhibit.id);
      }
    }
  });

  it('each room starts its chain at an exhibit with no previous', () => {
    for (const room of getRooms()) {
      const first = getExhibit(room.firstExhibit);
      expect(first?.room).toBe(room.id);
      expect(first?.previous).toBeNull();
      expect(getRoom(room.id)).toBe(room);
    }
  });

  it('the Numérique room is a complete 5-exhibit chain around 2026', () => {
    const exhibits = getRoomExhibits('numerique');
    expect(exhibits).toHaveLength(5);
    expect(exhibits.filter((e) => e.year < 2026)).toHaveLength(2);
    expect(exhibits.filter((e) => e.year > 2026)).toHaveLength(2);
    expect(getRoomSummary(getRoom('numerique')!)).toMatchObject({
      count: 5,
      firstYear: 2006,
      lastYear: 2046,
    });
  });
});

describe('data honesty', () => {
  it('documented exhibits are before 2026 and cite sources; future ones are not documented', () => {
    for (const exhibit of allExhibits()) {
      if (exhibit.status === 'documented') {
        expect(exhibit.year).toBeLessThan(2026);
        expect(exhibit.sources.length).toBeGreaterThan(0);
      }
      if (exhibit.year > 2026) {
        expect(['projected', 'fictional']).toContain(exhibit.status);
        expect(exhibit.sources).toHaveLength(0);
      }
    }
  });

  it('never invents audio files', () => {
    for (const exhibit of allExhibits()) {
      expect(exhibit.witness?.audio ?? null).toBeNull();
    }
  });
});

describe('tour', () => {
  it('covers every exhibit of every room exactly once, rooms in order', () => {
    const tour = getTour();
    expect(tour).toHaveLength(allExhibits().length);
    expect(new Set(tour.map((e) => e.id)).size).toBe(tour.length);
    const roomOrder = tour.map((e) => e.room).filter((room, i, all) => room !== all[i - 1]);
    expect(roomOrder).toEqual(getRooms().map((r) => r.id));
  });

  it('starts at the first exhibit of the first room and follows next links', () => {
    const tour = getTour();
    const rooms = getRooms();
    expect(tour[0]?.id).toBe(rooms[0]?.firstExhibit);
    expect(tour.slice(0, 5).map((e) => e.id)).toEqual(getRoomExhibits('numerique').map((e) => e.id));
    tour.forEach((exhibit, i) => {
      if (exhibit.next) expect(tour[i + 1]?.id).toBe(exhibit.next);
    });
  });

  it('gives each exhibit its position, neighbours and the next room', () => {
    const tour = getTour();
    const rooms = getRooms();
    const last = getTourStep(tour.at(-1)!.id)!;
    expect(last.index).toBe(tour.length);
    expect(last.next).toBeNull();
    expect(getTourStep(tour[0]!.id)).toMatchObject({ index: 1, previous: null });
    expect(getTourStep('inconnu')).toBeUndefined();
    expect(getNextRoom(rooms[0]!.id)?.id).toBe(rooms[1]!.id);
    expect(getNextRoom(rooms.at(-1)!.id)).toBeUndefined();
  });
});

describe('ephemeral exhibition', () => {
  it('lists exactly the "hasard-heureux" exhibits, at least one', () => {
    const ephemeral = getEphemeralExhibits();
    expect(ephemeral.length).toBeGreaterThan(0);
    expect(ephemeral.every((e) => e.origin === 'hasard-heureux')).toBe(true);
    expect(ephemeral).toHaveLength(allExhibits().filter((e) => e.origin === 'hasard-heureux').length);
  });
});
