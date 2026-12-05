// The registre (extension): each non-demo analysis is stored as pending, as
// an excerpt only, never the full text. In memory by default, so /registre
// says it is temporary. The rules never read it: it cannot change a verdict.
import { createHash } from 'node:crypto';
import type { RegistreEntry, Verdict } from '@app/shared';
import { fold, normalizeApostrophes } from './extract.js';

/** Emails and phones are masked first, then the text is cut to this length. */
export const EXCERPT_MAX = 120;

/** Storage cap: /registre only shows the 50 newest, so this stays invisible. */
const MAX_ENTRIES = 500;

export const EMAIL_MASK = '[e-mail masqué]';
export const PHONE_MASK = '[téléphone masqué]';

/** What the store keeps: the entry plus the hash used to dedupe. */
export interface StoredClaim extends RegistreEntry {
  hash: string;
}

export interface ClaimStore {
  /** Stores one claim; the same hash only increments `count`. */
  add(entry: StoredClaim): void;
  /** Newest first, at most `limit` entries (50 by default). */
  list(limit?: number): RegistreEntry[];
  /** The admin reset: DELETE /api/registre. */
  reset(): void;
}

const EMAIL_RE = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu;
/** Ten digits or more, with the usual separators (06 12 34 56 78). */
const PHONE_RE = /\+?\d(?:[\s.-]?\d){9,}/g;

/** The canonical text the hash is computed on: no case, accents or spacing. */
export function normalizeForHash(text: string): string {
  return fold(normalizeApostrophes(text))
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** SHA-256 of the normalized text, so the same text counts once. */
export function hashText(text: string): string {
  return createHash('sha256')
    .update(normalizeForHash(text), 'utf8')
    .digest('hex');
}

/** Masks emails and phone numbers first, then cuts the text to 120 chars. */
export function excerptOf(text: string): string {
  const masked = normalizeApostrophes(text)
    .replace(EMAIL_RE, EMAIL_MASK)
    .replace(PHONE_RE, PHONE_MASK);
  return masked.length > EXCERPT_MAX ? masked.slice(0, EXCERPT_MAX) : masked;
}

export interface NewClaim {
  id: string;
  at: Date;
  /** The full text: only its hash and its masked excerpt are kept. */
  text: string;
  verdict: Verdict;
  channel: 'web' | 'curl';
}

/** One pending entry: excerpt only, never the full text. */
export function createClaim(input: NewClaim): StoredClaim {
  return {
    id: input.id,
    createdAt: input.at.toISOString(),
    excerpt: excerptOf(input.text),
    mode: input.verdict.mode,
    level: input.verdict.level,
    status: input.verdict.status,
    ruleIds: input.verdict.hits.map((hit) => hit.id),
    channel: input.channel,
    state: 'pending',
    count: 1,
    hash: hashText(input.text),
  };
}

/** The default store: in memory, so the registre is lost on restart. */
export class MemoryClaimStore implements ClaimStore {
  private readonly entries = new Map<string, StoredClaim>();

  add(entry: StoredClaim): void {
    const known = this.entries.get(entry.hash);
    if (known) {
      known.count += 1;
      return;
    }
    this.entries.set(entry.hash, { ...entry });
    if (this.entries.size > MAX_ENTRIES) {
      const oldest = this.entries.keys().next();
      if (!oldest.done) this.entries.delete(oldest.value);
    }
  }

  list(limit = 50): RegistreEntry[] {
    return [...this.entries.values()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((stored) => ({
        id: stored.id,
        createdAt: stored.createdAt,
        excerpt: stored.excerpt,
        mode: stored.mode,
        level: stored.level,
        status: stored.status,
        ruleIds: [...stored.ruleIds],
        channel: stored.channel,
        state: stored.state,
        count: stored.count,
      }));
  }

  reset(): void {
    this.entries.clear();
  }
}
