import type { Exhibit, Room, RoomId } from '@app/shared';
import { mockExhibits, mockRooms } from './mockExhibits';

// The only door to museum data. Components must not import mockExhibits.
// Swap the implementation here when the API is ready.

export const TODAY_YEAR = 2026;
export const TIMELINE_START = 2006;
export const TIMELINE_END = 2046;

export interface RoomSummary extends Room {
  count: number;
  firstYear: number;
  lastYear: number;
}

export interface TourStep {
  exhibit: Exhibit;
  /** 1-based position in the whole tour. */
  index: number;
  total: number;
  previous: Exhibit | null;
  next: Exhibit | null;
}

const exhibitsById = new Map(mockExhibits.map((e) => [e.id, e]));

/** Exhibits after 2026 are memories of the future (they look faded). */
export function isFutureMemory(exhibit: Pick<Exhibit, 'year'>): boolean {
  return exhibit.year > TODAY_YEAR;
}

export function getRooms(): Room[] {
  return mockRooms;
}

export function getRoom(id: string): Room | undefined {
  return mockRooms.find((r) => r.id === id);
}

export function getExhibit(id: string): Exhibit | undefined {
  return exhibitsById.get(id);
}

/** Exhibits of a room, ordered by year. */
export function getRoomExhibits(roomId: RoomId): Exhibit[] {
  return mockExhibits.filter((e) => e.room === roomId).sort((a, b) => a.year - b.year);
}

export function getRoomSummary(room: Room): RoomSummary {
  const exhibits = getRoomExhibits(room.id);
  return {
    ...room,
    count: exhibits.length,
    firstYear: exhibits[0]?.year ?? TIMELINE_START,
    lastYear: exhibits[exhibits.length - 1]?.year ?? TIMELINE_END,
  };
}

/** Every exhibit of the guided tour: each room's chain, rooms in order. */
export function getTour(): Exhibit[] {
  const tour: Exhibit[] = [];
  for (const room of mockRooms) {
    let current = exhibitsById.get(room.firstExhibit);
    const seen = new Set<string>();
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      tour.push(current);
      current = current.next ? exhibitsById.get(current.next) : undefined;
    }
  }
  return tour;
}

export function getTourStep(exhibitId: string): TourStep | undefined {
  const tour = getTour();
  const position = tour.findIndex((e) => e.id === exhibitId);
  const exhibit = tour[position];
  if (!exhibit) return undefined;
  return {
    exhibit,
    index: position + 1,
    total: tour.length,
    previous: tour[position - 1] ?? null,
    next: tour[position + 1] ?? null,
  };
}

/** The next room after `roomId`, if any (for "Salle suivante"). */
export function getNextRoom(roomId: RoomId): Room | undefined {
  const position = mockRooms.findIndex((r) => r.id === roomId);
  return mockRooms[position + 1];
}

/** Exhibits of the temporary exhibition "Les hasards heureux". */
export function getEphemeralExhibits(): Exhibit[] {
  return mockExhibits.filter((e) => e.origin === 'hasard-heureux').sort((a, b) => a.year - b.year);
}
