export type EventId =
  | 'depart'
  | 'remous'
  | 'tunnel'
  | 'pause'
  | 'controle'
  | 'retour'
  | 'sortie';

export type Ambience = 'musee' | 'jour' | 'tunnel';
export type Lang = 'fr' | 'en';
export type TraverseeStatus = 'idle' | 'running' | 'finished';

export interface FiredEvent {
  id: EventId;
  at: number;
}

export interface TraverseeState {
  status: TraverseeStatus;
  startedAt: number | null;
  fired: FiredEvent[];
  ambience: Ambience;
  lang: Lang;
  shakingUntil: number | null;
  pauseOpen: boolean;
}

export interface ScheduleEntry {
  id: EventId;
  offsetMs: number;
}

export const CROSSING_DURATION_MS = 180_000;
export const SHAKE_DURATION_MS = 2_000;

export const TRAVERSEE_SCHEDULE: readonly ScheduleEntry[] = [
  { id: 'depart', offsetMs: 0 },
  { id: 'remous', offsetMs: 21_000 },
  { id: 'tunnel', offsetMs: 41_000 },
  { id: 'pause', offsetMs: 72_000 },
  { id: 'controle', offsetMs: 113_000 },
  { id: 'retour', offsetMs: 154_000 },
  { id: 'sortie', offsetMs: CROSSING_DURATION_MS },
];

export const INITIAL_TRAVERSEE_STATE: TraverseeState = {
  status: 'idle',
  startedAt: null,
  fired: [],
  ambience: 'musee',
  lang: 'fr',
  shakingUntil: null,
  pauseOpen: false,
};

export type TraverseeAction =
  | { type: 'start'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'trigger'; eventId: EventId; now: number }
  | { type: 'closePause' }
  | { type: 'stop' }
  | { type: 'reset' };

function applyEventEffect(
  state: TraverseeState,
  eventId: EventId,
  now: number,
  scheduledAt: number,
): TraverseeState {
  switch (eventId) {
    case 'depart':
      return { ...state, status: 'running', ambience: 'jour' };
    case 'remous': {
      const stillShaking = now < scheduledAt + SHAKE_DURATION_MS;
      return {
        ...state,
        shakingUntil: stillShaking ? scheduledAt + SHAKE_DURATION_MS : state.shakingUntil,
      };
    }
    case 'tunnel':
      return { ...state, ambience: 'tunnel' };
    case 'pause':
      return { ...state, pauseOpen: true };
    case 'controle':
      return { ...state, lang: 'en' };
    case 'retour':
      return { ...state, lang: 'fr' };
    case 'sortie':
      return {
        ...state,
        status: 'finished',
        ambience: 'musee',
        shakingUntil: null,
      };
  }
}

export function traverseeReducer(
  state: TraverseeState,
  action: TraverseeAction,
): TraverseeState {
  switch (action.type) {
    case 'start': {
      const base: TraverseeState = {
        ...INITIAL_TRAVERSEE_STATE,
        status: 'running',
        startedAt: action.now,
        fired: [{ id: 'depart', at: action.now }],
      };
      return applyEventEffect(base, 'depart', action.now, action.now);
    }

    case 'tick': {
      if (state.status !== 'running' || state.startedAt === null) {
        return state;
      }

      let next: TraverseeState =
        state.shakingUntil !== null && action.now >= state.shakingUntil
          ? { ...state, shakingUntil: null }
          : state;

      const alreadyFired = new Set(next.fired.map((entry) => entry.id));

      for (const entry of TRAVERSEE_SCHEDULE) {
        const scheduledAt = state.startedAt + entry.offsetMs;
        if (action.now < scheduledAt || alreadyFired.has(entry.id)) {
          continue;
        }
        alreadyFired.add(entry.id);
        next = applyEventEffect(
          {
            ...next,
            fired: [...next.fired, { id: entry.id, at: scheduledAt }],
          },
          entry.id,
          action.now,
          scheduledAt,
        );
      }

      return next;
    }

    case 'trigger': {
      const alreadyFired = state.fired.some((entry) => entry.id === action.eventId);
      const fired = alreadyFired
        ? state.fired
        : [...state.fired, { id: action.eventId, at: action.now }];
      const base: TraverseeState = {
        ...state,
        startedAt: state.startedAt ?? action.now,
        status: state.status === 'idle' ? 'running' : state.status,
        fired,
      };
      return applyEventEffect(base, action.eventId, action.now, action.now);
    }

    case 'closePause':
      return state.pauseOpen ? { ...state, pauseOpen: false } : state;

    case 'stop':
    case 'reset':
      return INITIAL_TRAVERSEE_STATE;
  }
}
