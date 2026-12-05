import { describe, expect, it } from 'vitest';
import { getTour } from './data/museum';
import { exhibitPath, tourStartPath } from './routes';

describe('tourStartPath (where /visite leads in a browser)', () => {
  it('is the first exhibit of the guided tour', () => {
    expect(tourStartPath()).toBe(exhibitPath(getTour()[0]?.id ?? ''));
    expect(tourStartPath()).toBe('/expo/le-nuage');
  });
});
