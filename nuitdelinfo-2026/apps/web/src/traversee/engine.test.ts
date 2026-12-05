import { describe, expect, it } from 'vitest';
import {
  CROSSING_DURATION_MS,
  INITIAL_TRAVERSEE_STATE,
  TRAVERSEE_SCHEDULE,
  traverseeReducer,
} from './engine';

describe('TRAVERSEE_SCHEDULE', () => {
  it('defines the crossing events in order ending with sortie at 180 s', () => {
    expect(TRAVERSEE_SCHEDULE.map((e) => e.id)).toEqual([
      'depart',
      'remous',
      'tunnel',
      'pause',
      'controle',
      'retour',
      'sortie',
    ]);

    for (let i = 1; i < TRAVERSEE_SCHEDULE.length; i += 1) {
      expect(TRAVERSEE_SCHEDULE[i]!.offsetMs).toBeGreaterThan(
        TRAVERSEE_SCHEDULE[i - 1]!.offsetMs,
      );
    }

    const last = TRAVERSEE_SCHEDULE[TRAVERSEE_SCHEDULE.length - 1]!;
    expect(last.id).toBe('sortie');
    expect(last.offsetMs).toBe(CROSSING_DURATION_MS);
  });
});

describe('traverseeReducer', () => {
  it('starts in jour ambience with depart logged (ids + timestamps only)', () => {
    const started = traverseeReducer(INITIAL_TRAVERSEE_STATE, {
      type: 'start',
      now: 1_000,
    });

    expect(started.status).toBe('running');
    expect(started.startedAt).toBe(1_000);
    expect(started.ambience).toBe('jour');
    expect(started.lang).toBe('fr');
    expect(started.fired).toEqual([{ id: 'depart', at: 1_000 }]);
    expect(Object.keys(started.fired[0]!)).toEqual(['id', 'at']);
  });

  it('fires each scheduled event once in order on tick and clears shake after 2 s', () => {
    let state = traverseeReducer(INITIAL_TRAVERSEE_STATE, {
      type: 'start',
      now: 0,
    });

    state = traverseeReducer(state, { type: 'tick', now: 21_000 });
    expect(state.fired.map((e) => e.id)).toEqual(['depart', 'remous']);
    expect(state.shakingUntil).toBe(23_000);

    // Repeating tick at same timestamp must not duplicate remous
    state = traverseeReducer(state, { type: 'tick', now: 21_500 });
    expect(state.fired.map((e) => e.id)).toEqual(['depart', 'remous']);

    // After 2 s shake expires
    state = traverseeReducer(state, { type: 'tick', now: 23_000 });
    expect(state.shakingUntil).toBeNull();

    state = traverseeReducer(state, { type: 'tick', now: 41_000 });
    expect(state.ambience).toBe('tunnel');

    state = traverseeReducer(state, { type: 'tick', now: 72_000 });
    expect(state.pauseOpen).toBe(true);

    state = traverseeReducer(state, { type: 'closePause' });
    expect(state.pauseOpen).toBe(false);

    state = traverseeReducer(state, { type: 'tick', now: 113_000 });
    expect(state.lang).toBe('en');

    state = traverseeReducer(state, { type: 'tick', now: 154_000 });
    expect(state.lang).toBe('fr');

    state = traverseeReducer(state, { type: 'tick', now: 180_000 });
    expect(state.status).toBe('finished');
    expect(state.ambience).toBe('musee');
    expect(state.fired.map((e) => e.id)).toEqual([
      'depart',
      'remous',
      'tunnel',
      'pause',
      'controle',
      'retour',
      'sortie',
    ]);
  });

  it('catches up all missed events in order after a long gap', () => {
    const started = traverseeReducer(INITIAL_TRAVERSEE_STATE, {
      type: 'start',
      now: 10_000,
    });

    const caughtUp = traverseeReducer(started, {
      type: 'tick',
      now: 10_000 + 120_000,
    });

    expect(caughtUp.fired.map((e) => e.id)).toEqual([
      'depart',
      'remous',
      'tunnel',
      'pause',
      'controle',
    ]);
    expect(caughtUp.ambience).toBe('tunnel');
    expect(caughtUp.pauseOpen).toBe(true);
    expect(caughtUp.lang).toBe('en');
    // Expired remous shake should not re-trigger during catch-up
    expect(caughtUp.shakingUntil).toBeNull();
  });

  it('triggers a single event from the demo panel without duplicating', () => {
    let state = traverseeReducer(INITIAL_TRAVERSEE_STATE, {
      type: 'trigger',
      eventId: 'tunnel',
      now: 5_000,
    });
    expect(state.ambience).toBe('tunnel');
    expect(state.fired).toEqual([{ id: 'tunnel', at: 5_000 }]);

    state = traverseeReducer(state, {
      type: 'trigger',
      eventId: 'controle',
      now: 6_000,
    });
    expect(state.lang).toBe('en');
    expect(state.fired.map((e) => e.id)).toEqual(['tunnel', 'controle']);
  });

  it('restores French, musee ambience, and clears all effects on stop and reset', () => {
    let state = traverseeReducer(INITIAL_TRAVERSEE_STATE, {
      type: 'start',
      now: 0,
    });
    state = traverseeReducer(state, { type: 'tick', now: 120_000 });
    state = traverseeReducer(state, { type: 'trigger', eventId: 'remous', now: 120_000 });

    const stopped = traverseeReducer(state, { type: 'stop' });
    expect(stopped).toEqual(INITIAL_TRAVERSEE_STATE);

    const reset = traverseeReducer(state, { type: 'reset' });
    expect(reset).toEqual(INITIAL_TRAVERSEE_STATE);
  });
});
