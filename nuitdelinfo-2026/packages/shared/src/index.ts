// Shared, types-only contracts between apps/api and apps/web.
// Update these BEFORE changing an API contract. Use `import type` so nothing
// from this package is needed at runtime.

// Le Vérificateur ("/verifier", "/methode", curl routes).
export * from './verificateur.js';

// Data Detective ("/expo/:id/enquete").
export * from './enquete.js';

export interface Section {
  id: string;
  heading: string;
  body: string;
}

/** GET /api/content */
export interface Content {
  title: string;
  tagline: string;
  sections: Section[];
}

// --- Museum (Le Musée des Mémoires du Futur) ---

export type RoomId = 'sante' | 'climat' | 'espace' | 'numerique' | 'societe';

export type Status = 'documented' | 'projected' | 'fictional' | 'unverified';

export type Origin =
  | 'savant-fou'
  | 'concours-lepine'
  | 'collectif'
  | 'equipe'
  | 'hasard-heureux';

export interface Exhibit {
  id: string;
  room: RoomId;
  year: number;
  previous: string | null;
  next: string | null;
  title: { fr: string; en: string };
  text: { fr: string; en: string };
  image: { src: string; alt: string } | null;
  status: Status;
  origin: Origin;
  sources: { label: string; url: string; date: string; kind: string }[];
  witness: null | { name: string; audio: string | null; transcript: string };
  anomaly: null | { clue: string; explanation: string };
  author: string;
}

export interface Room {
  id: RoomId;
  name: string;
  firstExhibit: string;
}

/** One step of the guided tour. GET /api/tour returns TourEntry[] in order. */
export interface TourEntry {
  id: string;
  room: RoomId;
  year: number;
}

/** A room with its period and size. Same shape as the web's RoomSummary. */
export interface RoomSummary extends Room {
  count: number;
  firstYear: number;
  lastYear: number;
}

/** One entry of GET /api/logs */
export interface LogEntry {
  timestamp: string; // ISO 8601
  route: string; // "METHOD /path"
  message: string;
}
