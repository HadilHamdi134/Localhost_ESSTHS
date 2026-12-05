// Data Detective: cleaning of a decision's reason. Pure: no I/O, no clock.
// The reason is shown to everyone in the journal, so it is made harmless and
// free of personal data before it is stored.

export const REASON_MIN = 10;
export const REASON_MAX = 200;

// TODO(registre): the Vérificateur's registre will export EMAIL_MASK and
// PHONE_MASK from apps/api/src/verificateur/registre.ts. It is not on `main`
// yet, so the two masks are inlined here (same intent). Switch to the registre's
// when it lands, so the museum has one definition of "personal data".
export const EMAIL_MASK = '[e-mail masqué]';
export const PHONE_MASK = '[téléphone masqué]';

const ESC = '\u001b';
const BEL = '\u0007';

// ESC [ … final byte (CSI), ESC ] … BEL or ESC \ (OSC, to the end if it never
// ends), then any lone ESC left over.
const CSI = new RegExp(String.raw`${ESC}\[[0-?]*[ -/]*[@-~]`, 'g');
const OSC = new RegExp(String.raw`${ESC}\][^${BEL}${ESC}]*(?:${BEL}|${ESC}\\|$)`, 'g');
const LONE_ESC = new RegExp(ESC, 'g');

// Invisible characters that hide text or reorder it (zero-width, bidi marks and
// overrides, BOM). Removed before masking so they cannot split an e-mail.
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
// 9 digits or more, in one run or split by up to two spaces, dots, dashes or
// brackets; may start with + or 00. Dates written 03/12/2026 are not matched.
const PHONE = /(?<![\p{L}\p{N}])(?:\+|00)?\d(?:[\s.()-]{0,2}\d){8,}(?![\p{L}\p{N}])/gu;

/**
 * 1. ANSI escape sequences removed. 2. Newlines and tabs become spaces, every
 * other control character is removed. 3. Runs of spaces collapse, then trim.
 * 4. E-mails and phone numbers are masked. The length check (10-200) is the
 * caller's, on the cleaned text: see `reasonLength`.
 */
export function cleanReason(raw: string): string {
  return raw
    .replace(CSI, '')
    .replace(OSC, '')
    .replace(LONE_ESC, '')
    .replace(/[\r\n\t\u2028\u2029]/g, ' ')
    .replace(/\p{Cc}/gu, '')
    .replace(INVISIBLE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(EMAIL, EMAIL_MASK)
    .replace(PHONE, PHONE_MASK);
}

/** Length in characters (code points), as a person counts them. */
export function reasonLength(cleaned: string): number {
  return [...cleaned].length;
}

export const isValidReason = (cleaned: string): boolean =>
  reasonLength(cleaned) >= REASON_MIN && reasonLength(cleaned) <= REASON_MAX;
