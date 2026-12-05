// Navigation of the guided tour, from data.ts. Shared by the routes and tests.
import type { Exhibit, Room } from '@app/shared';
import { getExhibit, getRooms, getTour } from '../data.js';
import type { ExpoNav, NavTarget, TourPosition } from './screens.js';

function target(exhibit: Exhibit, rooms: Room[]): NavTarget {
  return {
    id: exhibit.id,
    title: exhibit.title.fr,
    year: exhibit.year,
    roomName: rooms.find((r) => r.id === exhibit.room)?.name ?? exhibit.room,
  };
}

/** Where the exhibit sits in the whole tour, or null if it is not in it. */
export function tourPosition(id: string): TourPosition | null {
  const tour = getTour();
  const at = tour.findIndex((t) => t.id === id);
  return at < 0 ? null : { index: at + 1, total: tour.length };
}

/** Previous, next, and (at the end of a chain) the next room's first step. */
export function expoNav(exhibit: Exhibit): ExpoNav {
  const rooms = getRooms();
  const link = (id: string | null): NavTarget | null => {
    const found = id === null ? undefined : getExhibit(id);
    return found ? target(found, rooms) : null;
  };
  let nextRoom: NavTarget | null = null;
  if (exhibit.next === null) {
    const tour = getTour();
    const at = tour.findIndex((t) => t.id === exhibit.id);
    const after = at < 0 ? undefined : tour[at + 1];
    const found = after && after.room !== exhibit.room ? getExhibit(after.id) : undefined;
    nextRoom = found ? target(found, rooms) : null;
  }
  return { previous: link(exhibit.previous), next: link(exhibit.next), nextRoom };
}
