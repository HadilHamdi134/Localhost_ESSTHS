import { describe, expect, it } from 'vitest';
import { EMAIL_MASK, PHONE_MASK, REASON_MAX, REASON_MIN, cleanReason, isValidReason, reasonLength } from './clean.js';

const ESC = String.fromCharCode(27);
const BEL = String.fromCharCode(7);

describe('7. cleanReason', () => {
  it('removes ANSI colour sequences (CSI)', () => {
    expect(cleanReason(`${ESC}[31mrouge${ESC}[0m très bien vérifié`)).toBe('rouge très bien vérifié');
    expect(cleanReason(`${ESC}[1;33;40mx${ESC}[0m`)).toBe('x');
    expect(cleanReason(`a${ESC}[2Jb${ESC}[10;20Hc`)).toBe('abc');
  });

  it('removes OSC sequences ended by BEL or by ESC backslash', () => {
    expect(cleanReason(`${ESC}]0;titre piégé${BEL}texte propre ici`)).toBe('texte propre ici');
    expect(cleanReason(`${ESC}]8;;https://evil.example${ESC}\\lien${ESC}]8;;${ESC}\\`)).toBe('lien');
  });

  it('removes an OSC that never ends, up to the end', () => {
    expect(cleanReason(`avant ${ESC}]0;jamais fini`)).toBe('avant');
  });

  it('removes lone ESC characters and leaves no ESC at all', () => {
    const out = cleanReason(`a${ESC}b${ESC}`);
    expect(out).toBe('ab');
    expect(out).not.toContain(ESC);
  });

  it('turns newlines and tabs into one space, and removes other controls', () => {
    expect(cleanReason('une\nraison\r\nsur\tplusieurs\u2028lignes')).toBe('une raison sur plusieurs lignes');
    expect(cleanReason('a\u0000b\u0007c\u0008d\u007fe\u009bf')).toBe('abcdef');
  });

  it('collapses runs of spaces and trims', () => {
    expect(cleanReason('   trop     d espaces   ici  ')).toBe('trop d espaces ici');
  });

  it('gives an empty string for a reason made only of control characters', () => {
    expect(cleanReason('\u0000\u0001\u0002\u001b[0m\n\t\r')).toBe('');
    expect(cleanReason('   \n\t  ')).toBe('');
    expect(isValidReason(cleanReason('\u0000\u0001\u0002\n\n\n\n\n\n\n\n\n\n\n'))).toBe(false);
  });

  it('removes zero-width and bidi characters, so they cannot hide text', () => {
    expect(cleanReason('ab\u200Bcd\u202Eef\uFEFFgh')).toBe('abcdefgh');
  });

  it('masks e-mails, even split by an invisible character', () => {
    expect(cleanReason('écrire à marie.dupont+musee@example.fr merci')).toBe(`écrire à ${EMAIL_MASK} merci`);
    expect(cleanReason('mail: a\u200B@b.co ok')).toBe(`mail: ${EMAIL_MASK} ok`);
    expect(cleanReason('Zoé.Müller@université.fr')).toBe(EMAIL_MASK);
  });

  it.each([
    ['06 12 34 56 78', 'appelez le 06 12 34 56 78 svp'],
    ['0612345678', 'appelez le 0612345678 svp'],
    ['+33 6 12 34 56 78', 'appelez le +33 6 12 34 56 78 svp'],
    ['(01) 23-45-67-89', 'appelez le (01) 23-45-67-89 svp'],
    ['06.12.34.56.78', 'appelez le 06.12.34.56.78 svp'],
    ['00216 71 123 456', 'appelez le 00216 71 123 456 svp'],
  ])('masks the phone number %s', (_phone, text) => {
    const out = cleanReason(text);
    expect(out).toContain(PHONE_MASK);
    expect(out).not.toMatch(/\d{4}/);
  });

  it.each(['en 2021 puis 2022', 'consultée le 03/12/2026', 'lancement 2021, images 2022', 'règle n°3', 'version 12.345'])(
    'does not mask ordinary numbers: %s',
    (text) => {
      expect(cleanReason(text)).toBe(text);
    },
  );

  it('keeps accents and ordinary punctuation', () => {
    expect(cleanReason('Sans date, on ne sait pas quand la source a été lue. »')).toBe(
      'Sans date, on ne sait pas quand la source a été lue. »',
    );
  });

  it('is idempotent, and never returns control characters', () => {
    const dirty = `${ESC}[31m x ${ESC}]0;t${BEL}\n\u0000 06 12 34 56 78 a@b.fr `;
    const once = cleanReason(dirty);
    expect(cleanReason(once)).toBe(once);
    expect(once).not.toMatch(/\p{Cc}/u);
  });

  it('is pure: the same input gives the same output', () => {
    const input = `${ESC}[31mx${ESC}[0m 06 12 34 56 78`;
    expect(cleanReason(input)).toBe(cleanReason(input));
  });
});

describe('the 10-200 length check, after cleaning', () => {
  const text = (n: number): string => 'é'.repeat(n);

  it('accepts 10 to 200 characters and refuses 9 and 201', () => {
    expect([9, 10, 200, 201].map((n) => isValidReason(text(n)))).toEqual([false, true, true, false]);
    expect(REASON_MIN).toBe(10);
    expect(REASON_MAX).toBe(200);
  });

  it('counts characters, not UTF-16 units', () => {
    expect(reasonLength('😀'.repeat(10))).toBe(10);
    expect(isValidReason('😀'.repeat(10))).toBe(true);
  });
});
