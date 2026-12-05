import { describe, expect, it } from 'vitest';
import { getExhibit, getRoomExhibits, getRooms } from '../data/museum';
import { en } from '../i18n/en';
import { fr } from '../i18n/fr';
import {
  CROSSING_SPEED,
  ENABLED_GLITCHES,
  FRAGMENTS_3,
  FRAGMENTS_4,
  GLITCHES,
  NOTHING_OPTION,
  WITNESS_DATES,
  buildMessage,
  dialogModel,
  findGlitch,
  totalGlitches,
} from './glitches';
import type { GlitchId, MatchContext } from './glitches';
import { homePath, roomPath, roomsPath, traverseePath } from '../routes';

const ALL4: GlitchId[] = ['archives-2047', 'temoin-2019', 'salle-oubli', 'signal-307'];
const ctx = (pathname: string, fired: MatchContext['traverseeFired'] = []): MatchContext => ({
  pathname,
  traverseeFired: fired,
  speed: CROSSING_SPEED,
});

describe('definitions', () => {
  it('has 4 definitions with unique ids and orders 1-4', () => {
    expect(GLITCHES).toHaveLength(4);
    expect(new Set(GLITCHES.map((g) => g.id)).size).toBe(4);
    expect(GLITCHES.map((g) => g.order).sort()).toEqual([1, 2, 3, 4]);
  });

  it('every glitch has its strings in fr and en', () => {
    for (const lang of [fr, en]) {
      for (const glitch of GLITCHES) {
        const entry = lang.matrice.glitches[glitch.id];
        expect(entry.name).not.toBe('');
        expect(entry.clue).not.toBe('');
        expect(entry.explanation).not.toBe('');
      }
    }
  });

  it('ships with temoin-2019 disabled (counter / 3)', () => {
    expect(ENABLED_GLITCHES).not.toContain('temoin-2019');
    expect(totalGlitches()).toBe(3);
    expect(totalGlitches(ALL4)).toBe(4);
  });
});

describe('targets exist in the data', () => {
  it('has the Numérique room and the routes', () => {
    expect(getRooms().map((room) => room.id)).toContain('numerique');
    expect(roomPath('numerique')).toBe('/salle/numerique');
    expect(homePath).toBe('/');
    expect(roomsPath).toBe('/salles');
    expect(traverseePath).toBe('/traversee');
  });

  it('has both witnesses and the exhibits the explanation names', () => {
    const prompt = getExhibit('le-prompt');
    const interfaceInvisible = getExhibit('interface-invisible');
    expect(prompt?.witness).toBeTruthy();
    expect(interfaceInvisible?.witness).toBeTruthy();
    expect(interfaceInvisible?.year).toBe(2034);
    expect(interfaceInvisible?.witness?.name).toContain('2046');
    expect(Object.keys(WITNESS_DATES).sort()).toEqual(['interface-invisible', 'le-prompt']);
  });

  it('keeps the sentence above the map', () => {
    expect(fr.home.mapIntro.startsWith('Cinq salles')).toBe(true);
    expect(fr.rooms.mapCount.startsWith('Cinq salles')).toBe(true);
    expect(en.home.mapIntro.startsWith('Five rooms')).toBe(true);
    expect(en.rooms.mapCount.startsWith('Five rooms')).toBe(true);
  });

  it('the museum still has 5 rooms and unchanged exhibits (non-regression)', () => {
    expect(getRooms()).toHaveLength(5);
    const exhibits = getRooms().flatMap((room) => getRoomExhibits(room.id));
    expect(exhibits.every((exhibit) => exhibit.anomaly === null)).toBe(true);
    expect(exhibits.map((e) => e.id)).toContain('regard-webb');
  });
});

describe('matching', () => {
  it('finds each glitch on its page and not elsewhere', () => {
    expect(findGlitch('archives-2047', ctx('/salle/numerique'), ALL4)?.id).toBe('archives-2047');
    expect(findGlitch('archives-2047', ctx('/salle/climat'), ALL4)).toBeNull();
    expect(findGlitch('temoin-2019', ctx('/expo/interface-invisible'), ALL4)?.id).toBe(
      'temoin-2019',
    );
    expect(findGlitch('temoin-2019', ctx('/expo/le-prompt'), ALL4)).toBeNull();
    expect(findGlitch('signal-307', ctx('/'), ALL4)).toBeNull();
  });

  it('salle-oubli works on / and /salles only', () => {
    expect(findGlitch('salle-oubli', ctx('/'))?.id).toBe('salle-oubli');
    expect(findGlitch('salle-oubli', ctx('/salles'))?.id).toBe('salle-oubli');
    expect(findGlitch('salle-oubli', ctx('/traversee'))).toBeNull();
  });

  it('signal-307 needs the tunnel fired and the demo speed', () => {
    expect(findGlitch('signal-307', ctx('/traversee'))).toBeNull();
    expect(findGlitch('signal-307', ctx('/traversee', ['depart', 'remous']))).toBeNull();
    expect(findGlitch('signal-307', ctx('/traversee', ['depart', 'tunnel']))?.id).toBe(
      'signal-307',
    );
    const real = { ...ctx('/traversee', ['tunnel']), speed: 'real' as unknown as 'demo' };
    expect(findGlitch('signal-307', real)).toBeNull();
  });

  it('« rien de précis » never matches', () => {
    for (const path of ['/', '/salles', '/salle/numerique', '/traversee']) {
      expect(findGlitch(NOTHING_OPTION, ctx(path, ['tunnel']), ALL4)).toBeNull();
    }
  });

  it('a disabled glitch never matches', () => {
    expect(findGlitch('temoin-2019', ctx('/expo/interface-invisible'))).toBeNull();
  });
});

describe('final message', () => {
  const sentence = (lang: typeof fr | typeof en, enabled: readonly GlitchId[]) =>
    buildMessage(enabled, lang.matrice.fragments, enabled).text;

  it('gives the full sentence with 4 and with 3 anomalies', () => {
    expect(sentence(fr, ALL4)).toBe("Le futur n'est pas encore écrit.");
    expect(sentence(en, ALL4)).toBe('The future is not yet written.');
    expect(sentence(fr, ENABLED_GLITCHES)).toBe("Le futur n'est pas encore écrit.");
    expect(sentence(en, ENABLED_GLITCHES)).toBe('The future is not yet written.');
  });

  it('follows anomaly order, never discovery order', () => {
    const found: GlitchId[] = ['signal-307', 'archives-2047', 'salle-oubli'];
    const message = buildMessage(found, fr.matrice.fragments, ALL4);
    expect(message.text).toBe("Le futur … encore écrit.");
    const three = buildMessage(found, fr.matrice.fragments);
    expect(three.text).toBe("Le futur n'est pas encore écrit.");
    expect(three.complete).toBe(true);
  });

  it('shows « … » for the missing fragments', () => {
    const message = buildMessage(['signal-307'], fr.matrice.fragments);
    expect(message.text).toBe('… … écrit.');
    expect(message.complete).toBe(false);
    expect(buildMessage([], en.matrice.fragments, ALL4).text).toBe('… … … …');
  });

  it('has as many parts as the counter total', () => {
    expect(buildMessage([], fr.matrice.fragments).parts).toHaveLength(3);
    expect(buildMessage([], fr.matrice.fragments, ALL4).parts).toHaveLength(4);
    expect(FRAGMENTS_3).toHaveLength(3);
    expect(FRAGMENTS_4).toHaveLength(4);
  });
});

describe('report dialog model', () => {
  it('lists only the unfound enabled clues', () => {
    expect(dialogModel([])).toEqual({
      kind: 'form',
      options: ['archives-2047', 'salle-oubli', 'signal-307'],
    });
    expect(dialogModel(['salle-oubli'])).toEqual({
      kind: 'form',
      options: ['archives-2047', 'signal-307'],
    });
  });

  it('has no radio options once everything is found', () => {
    expect(dialogModel(['archives-2047', 'salle-oubli', 'signal-307'])).toEqual({ kind: 'all' });
    expect(dialogModel(ALL4.slice(0, 3))).toEqual({
      kind: 'form',
      options: ['signal-307'],
    });
  });
});
