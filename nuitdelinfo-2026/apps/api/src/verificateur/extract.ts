// Pure extraction for Le Vérificateur: a text in, features out.
// No I/O, no clock, no randomness, so the verdict is reproducible.
//
// Text matching (used by every word-based rule): lowercase, fold accents,
// drop URLs before scanning years, figures and words, then match markers on
// the folded text. Displays come from the lowercase text, so accents survive.

const URL_RE = /\bhttps?:\/\/[^\s<>"'`«»]+/gi;

const MONTHS =
  'janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre';

/** A (1 000 | 20xx) year, computed on the URL-free text. */
const YEAR_RE = /\b(?:1[0-9]{3}|20[0-9]{2})\b/g;

const TERMINATORS = new Set(['.', '!', '?', '…']);

/** Letters only: an apostrophe splits "l'Université" into "l" + "Université". */
const NAME_TOKEN_RE = /[\p{L}\p{N}]+/gu;
const CAPITAL_RE = /^\p{Lu}/u;

const NAME_CONNECTORS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'et']);
const NAME_SKIP = new Set([
  'en',
  'un',
  'une',
  'janvier',
  'fevrier',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'aout',
  'septembre',
  'octobre',
  'novembre',
  'decembre',
]);

/** A name is at most this many words: "Université de Lyon" is 3. */
const NAME_WORDS_MAX = 6;

const NUMBER_SRC = String.raw`\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+(?:[.,]\d+)?`;
const UNIT_SRC = String.raw`%|pour cent|millions?|milliards?|mille|ans?|euros?|€|\$|km|kilometres?|metres?|mots|personnes|habitants|degres?|°c|fois|heures?|jours?`;
/** A figure: a number + a unit or a percentage ("2 000 ans", "40 %"). */
const FIGURE_RE = new RegExp(String.raw`\b(${NUMBER_SRC})\s*(${UNIT_SRC})(?!\p{L})`, 'gu');

const FUTURE_WORDS = new Set([
  'sera',
  'seront',
  'va',
  'vont',
  "d'ici",
  'prevu',
  'prevue',
  'prevus',
  'prevues',
  'devrait',
  'devraient',
  'will',
  'aura',
  'auront',
  'fera',
  'feront',
  'ira',
  'iront',
  'pourra',
  'pourront',
]);
/** 6+ letters ending in -ra / -ront, e.g. "permettra", "deviendront". */
const FUTURE_SUFFIX_RE = /\b\p{Ll}{4,}(?:ra|ront)\b/gu;
/** Not future markers: Latin/loan words that merely end in -ra. */
const FUTURE_SUFFIX_STOP = new Set([
  'camera',
  'cameras',
  'opera',
  'operas',
  'extra',
  'extras',
  'sahara',
  'affront',
  'orchestra',
  'lycra',
  'ultra',
  'infra',
  'supra',
  'contra',
  'intra',
  'spectra',
  'libra',
  'algebra',
]);

const STOP_WORDS = new Set([
  'alors',
  'aujourd',
  'aussi',
  'autre',
  'autres',
  'avant',
  'avec',
  'avoir',
  'beaucoup',
  'bien',
  'cette',
  'ces',
  'comme',
  'dans',
  'depuis',
  'des',
  'donc',
  'elle',
  'elles',
  'encore',
  'entre',
  'etre',
  'faire',
  'fait',
  'leur',
  'leurs',
  'mais',
  'meme',
  'moins',
  'nous',
  'parce',
  'plus',
  'pour',
  'quand',
  'sans',
  'selon',
  'sont',
  'sous',
  'sur',
  'tout',
  'tous',
  'toute',
  'toutes',
  'tres',
  'trop',
  'une',
  'vers',
  'vous',
]);

interface Marker {
  label: string;
  re: RegExp;
}

const ABSOLUTE_MARKERS: Marker[] = [
  { label: 'toujours', re: /\btoujours\b/g },
  { label: 'jamais', re: /\bjamais\b/g },
  { label: '100 %', re: /\b100\s*%/g },
  { label: 'prouvé', re: /\bprouve(?:e)?s?\b/g },
  { label: 'garanti', re: /\bgaranti(?:e)?s?\b/g },
  { label: 'sans aucun doute', re: /\bsans aucun doute\b/g },
];

const SENSATIONAL_MARKERS: Marker[] = [
  { label: '!!', re: /!{2,}/g },
  { label: 'choc', re: /\bchocs?\b/g },
  { label: 'incroyable', re: /\bincroyables?\b/g },
  { label: 'scandale', re: /\bscandales?\b/g },
  { label: 'ils ne veulent pas', re: /\bils ne veulent pas\b/g },
  { label: 'partagez', re: /\bpartagez\b/g },
  { label: 'avant que ce soit supprimé', re: /\bavant que ce soit supprime\b/g },
];

const VAGUE_MARKERS: Marker[] = [
  { label: 'des experts', re: /\bdes experts\b/g },
  { label: 'des scientifiques', re: /\bdes scientifiques\b/g },
  { label: 'on dit', re: /\bon dit\b/g },
  { label: 'selon certains', re: /\bselon certains\b/g },
  { label: 'une étude', re: /\bune etude\b/g },
];

const MECHANISM_MARKERS: Marker[] = [
  { label: 'grâce aux', re: /\bgrace au(?:x)?\b/g },
  { label: 'parce que', re: /\bparce que\b/g },
  { label: 'permettra', re: /\bpermet(?:tra)?\b/g },
  { label: "en s'appuyant sur", re: /\ben s'appuyant sur\b/g },
  { label: 'à partir de', re: /\ba partir d[ue]\b/g },
];

const CERTAINTY_MARKERS: Marker[] = [
  { label: 'sera forcément', re: /\bsera forcement\b/g },
  { label: 'certainement', re: /\bcertainement\b/g },
  { label: 'sans aucun doute', re: /\bsans aucun doute\b/g },
  { label: '100 %', re: /\b100\s*%/g },
  { label: 'garanti', re: /\bgaranti(?:e)?s?\b/g },
];

const LEAP_MARKERS: Marker[] = [
  { label: 'immortalité', re: /\bimmortalite\b/g },
  { label: 'téléportation', re: /\bteleportation\b/g },
  { label: 'voyage dans le temps', re: /\bvoyage dans le temps\b/g },
  { label: 'énergie illimitée', re: /\benergie illimitee\b/g },
  { label: 'instantanément', re: /\binstantane\b/g },
];

const OPINION_MARKERS: Marker[] = [
  { label: 'je pense', re: /\bje pense\b/g },
  { label: 'à mon avis', re: /\ba mon avis\b/g },
  { label: 'il faut', re: /\bil faut\b/g },
  { label: "c'est mieux", re: /\bc'est mieux\b/g },
];

/** Triggers of a named source (E2) and of a named forecast (F3). */
const SOURCE_TRIGGER_RE = /\b(?:selon|d'apres|rapport de|etude publiee)\b/g;
const FORECAST_TRIGGER_RE = /\b(?:rapport|previsions?|scenarios?)\b/g;

const DAY_DATE_RE = new RegExp(String.raw`\b\d{1,2}(?:er)?\s+(?:${MONTHS})\s+\d{4}\b`, 'g');
const MONTH_DATE_RE = new RegExp(String.raw`\b(?:${MONTHS})\s+\d{4}\b`, 'g');

export type SentenceMode = 'future' | 'past' | 'neutral';

export interface Span {
  start: number;
  end: number;
  text: string;
}

export interface ExtractedFigure {
  value: string;
  sentenceIndex: number;
}

export interface ExtractedSource {
  name: string;
  sentenceIndex: number;
}

export interface ExtractedVagueSource {
  expression: string;
  sentenceIndex: number;
}

export interface SentenceInfo {
  index: number;
  start: number;
  end: number;
  text: string;
  hasUrl: boolean;
  years: number[];
  mode: SentenceMode;
  figures: string[];
  namedSources: string[];
  vagueSources: string[];
  followedBySourceLine: boolean;
}

export interface Features {
  text: string;
  sentences: SentenceInfo[];
  years: number[];
  /** Years 2020–2026: present-day steps that link a future to today. */
  presentSteps: number[];
  urls: string[];
  figures: ExtractedFigure[];
  namedSources: ExtractedSource[];
  vagueSources: ExtractedVagueSource[];
  absoluteWords: string[];
  sensational: string[];
  mechanism: string[];
  forecasts: string[];
  leaps: string[];
  certainty: string[];
  opinions: string[];
  preciseDates: string[];
  percentagesOver100: number[];
  words: string[];
  hasFutureSentence: boolean;
  hasPastYear: boolean;
}

interface UrlRange {
  start: number;
  end: number;
  url: string;
}

/** Curly apostrophes become straight ones, in place (same length). */
export function normalizeApostrophes(text: string): string {
  return text.normalize('NFC').replace(/[’‘]/g, "'");
}

/** Lowercase and fold accents, keeping the length so indexes map back. */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
}

function slice(lower: string, folded: string, start: number, end: number): string {
  return folded.length === lower.length ? lower.slice(start, end) : folded.slice(start, end);
}

function spanList(lower: string, folded: string, re: RegExp): Span[] {
  return [...folded.matchAll(re)].map((match) => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    return { start, end, text: slice(lower, folded, start, end) };
  });
}

function overlaps(a: Span, b: Span): boolean {
  return a.start < b.end && b.start < a.end;
}

function markerValues(lower: string, folded: string, markers: Marker[]): string[] {
  const values: string[] = [];
  for (const marker of markers) {
    for (const span of spanList(lower, folded, marker.re)) values.push(span.text);
  }
  return values;
}

function maskUrls(text: string): { masked: string; urls: UrlRange[] } {
  const chars = text.split('');
  const urls: UrlRange[] = [];
  for (const match of text.matchAll(URL_RE)) {
    const raw = match[0].replace(/[.,;:!?]+$/, '');
    if (!raw) continue;
    const start = match.index ?? 0;
    const end = start + raw.length;
    urls.push({ start, end, url: raw });
    for (let i = start; i < end; i += 1) chars[i] = ' ';
  }
  return { masked: chars.join(''), urls };
}

function trimRange(
  masked: string,
  start: number,
  end: number,
): { start: number; end: number } {
  let from = start;
  let to = end;
  while (from < to && /\s/.test(masked.charAt(from))) from += 1;
  while (to > from && /\s/.test(masked.charAt(to - 1))) to -= 1;
  return { start: from, end: to };
}

interface SentenceRange {
  start: number;
  end: number;
  hasUrl: boolean;
}

function sentenceRanges(masked: string, urls: UrlRange[]): SentenceRange[] {
  const ranges: SentenceRange[] = [];
  let start = 0;
  for (let i = 0; i < masked.length; i += 1) {
    if (!TERMINATORS.has(masked.charAt(i))) continue;
    let end = i + 1;
    while (end < masked.length && TERMINATORS.has(masked.charAt(end))) end += 1;
    const next = masked.charAt(end);
    if (end >= masked.length || next === '' || /\s/.test(next)) {
      // URLs are spaces after masking, so the untrimmed range still holds them.
      const hasUrl = urls.some((url) => url.start < end && url.end > start);
      ranges.push({ ...trimRange(masked, start, end), hasUrl });
      start = end;
      i = end - 1;
    }
  }
  if (start < masked.length) {
    const hasUrl = urls.some((url) => url.start < masked.length && url.end > start);
    ranges.push({ ...trimRange(masked, start, masked.length), hasUrl });
  }
  return ranges.filter((range) => range.end > range.start);
}

function foldWord(word: string): string {
  return fold(word.toLowerCase());
}

function isCapitalized(word: string): boolean {
  return CAPITAL_RE.test(word);
}

/** First capitalized name after a source trigger, e.g. "Université de Lyon". */
function findCapitalizedName(after: string): string | null {
  const parts: string[] = [];
  for (const match of after.matchAll(NAME_TOKEN_RE)) {
    const word = match[0];
    const folded = foldWord(word);
    if (parts.length === 0) {
      if (!isCapitalized(word) || NAME_SKIP.has(folded)) continue;
      parts.push(word);
      continue;
    }
    if (parts.length >= NAME_WORDS_MAX) break;
    if (isCapitalized(word) || NAME_CONNECTORS.has(folded)) {
      parts.push(word);
      continue;
    }
    break;
  }
  while (parts.length > 0 && NAME_CONNECTORS.has(foldWord(parts.at(-1) ?? ''))) parts.pop();
  return parts.length > 0 ? parts.join(' ') : null;
}

function namedSourcesIn(raw: string, folded: string, hasUrl: boolean): string[] {
  if (hasUrl) return [];
  return unique(
    spanList(raw.toLowerCase(), folded, SOURCE_TRIGGER_RE).flatMap((trigger) => {
      const tail =
        raw.length === folded.length ? raw.slice(trigger.end) : folded.slice(trigger.end);
      const name = findCapitalizedName(tail);
      return name ? [name] : [];
    }),
  );
}

function forecastsIn(raw: string, folded: string): string[] {
  return unique(
    spanList(raw.toLowerCase(), folded, FORECAST_TRIGGER_RE).flatMap((trigger) => {
      const tail =
        raw.length === folded.length ? raw.slice(trigger.end) : folded.slice(trigger.end);
      const name = findCapitalizedName(tail);
      return name ? [name] : [];
    }),
  );
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function matchYears(text: string): number[] {
  return [...text.matchAll(YEAR_RE)].map((match) => Number(match[0]));
}

function hasFutureMarker(foldedSentence: string): boolean {
  for (const word of foldedSentence.match(/[\p{Ll}']+/gu) ?? []) {
    if (FUTURE_WORDS.has(word)) return true;
  }
  for (const match of foldedSentence.matchAll(FUTURE_SUFFIX_RE)) {
    if (!FUTURE_SUFFIX_STOP.has(match[0])) return true;
  }
  return false;
}

function sentenceMode(years: number[], foldedSentence: string): SentenceMode {
  if (years.some((year) => year > 2026)) return 'future';
  if (years.length === 0 && hasFutureMarker(foldedSentence)) return 'future';
  if (years.some((year) => year < 2020)) return 'past';
  return 'neutral';
}

function preciseDatesIn(lower: string, folded: string): Span[] {
  const days = spanList(lower, folded, DAY_DATE_RE);
  const months = spanList(lower, folded, MONTH_DATE_RE).filter(
    (month) => !days.some((day) => overlaps(day, month)),
  );
  return [...days, ...months];
}

function figureSpans(lower: string, folded: string): Span[] {
  return spanList(lower, folded, FIGURE_RE);
}

export function extract(text: string): Features {
  const normalized = normalizeApostrophes(text);
  const { masked, urls } = maskUrls(normalized);
  const lower = normalized.toLowerCase();
  const folded = fold(lower);

  const sentences: SentenceInfo[] = sentenceRanges(masked, urls).map(
    (range, index) => {
      const raw = normalized.slice(range.start, range.end);
      const sentenceLower = lower.slice(range.start, range.end);
      const sentenceFolded = folded.slice(range.start, range.end);
      const sentenceMasked = masked.slice(range.start, range.end);
      const years = matchYears(sentenceMasked);
      const hasUrl = range.hasUrl;
      const sourceLine = masked.slice(range.end);
      return {
        index,
        start: range.start,
        end: range.end,
        text: raw,
        hasUrl,
        years,
        mode: sentenceMode(years, sentenceFolded),
        figures: figureSpans(sentenceLower, sentenceFolded).map((span) =>
          span.text.replace(/\s+/g, ' '),
        ),
        namedSources: namedSourcesIn(raw, sentenceFolded, hasUrl),
        vagueSources: markerValues(sentenceLower, sentenceFolded, VAGUE_MARKERS),
        followedBySourceLine: /^\s*Sources?\s*:/i.test(sourceLine),
      };
    },
  );

  const dates = preciseDatesIn(lower, folded);
  const figures: ExtractedFigure[] = [];
  const namedSources: ExtractedSource[] = [];
  const vagueSources: ExtractedVagueSource[] = [];

  for (const sentence of sentences) {
    for (const value of sentence.figures) {
      figures.push({ value, sentenceIndex: sentence.index });
    }
    for (const name of sentence.namedSources) {
      namedSources.push({ name, sentenceIndex: sentence.index });
    }
    for (const expression of sentence.vagueSources) {
      vagueSources.push({ expression, sentenceIndex: sentence.index });
    }
  }

  const percentagesOver100: number[] = [];
  for (const span of figureSpans(lower, folded)) {
    const foldedValue = fold(span.text);
    if (!foldedValue.includes('%') && !foldedValue.includes('pour cent')) continue;
    const [number = ''] = foldedValue.split(/\s*(?:%|pour cent)\s*/u);
    const value = Number(number.replace(/[ \u00a0\u202f]/g, '').replace(',', '.'));
    if (Number.isFinite(value) && value > 100) percentagesOver100.push(value);
  }

  const years = matchYears(masked);

  return {
    text: normalized,
    sentences,
    years,
    presentSteps: years.filter((year) => year >= 2020 && year <= 2026),
    urls: urls.map((range) => range.url),
    figures,
    namedSources,
    vagueSources,
    absoluteWords: markerValues(lower, folded, ABSOLUTE_MARKERS),
    sensational: sensationalMarkers(normalized, lower, folded),
    mechanism: markerValues(lower, folded, MECHANISM_MARKERS),
    forecasts: sentences.flatMap((sentence) =>
      forecastsIn(sentence.text, fold(sentence.text.toLowerCase())),
    ),
    leaps: markerValues(lower, folded, LEAP_MARKERS),
    certainty: markerValues(lower, folded, CERTAINTY_MARKERS),
    opinions: markerValues(lower, folded, OPINION_MARKERS),
    preciseDates: dates.map((date) => date.text),
    percentagesOver100,
    words: contentWords(folded),
    hasFutureSentence: sentences.some((sentence) => sentence.mode === 'future'),
    hasPastYear: years.some((year) => year < 2020),
  };
}

/** W2: markers, plus "at least 3 words in capitals" (needs original case). */
function sensationalMarkers(text: string, lower: string, folded: string): string[] {
  const values = markerValues(lower, folded, SENSATIONAL_MARKERS);
  const capitals = [...text.matchAll(/\b\p{Lu}{2,}\b/gu)];
  if (capitals.length >= 3) values.push('mots en capitales');
  return values;
}

function contentWords(folded: string): string[] {
  const words = new Set<string>();
  for (const match of folded.matchAll(/\p{Ll}+/gu)) {
    const word = match[0];
    if (word.length >= 4 && !STOP_WORDS.has(word)) words.add(word);
  }
  return [...words];
}

/** Last two hostname labels, or the last three for gouv.fr, co.uk, ac.uk, … */
export function domainOf(url: string): string | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  const labels = host.replace(/^www\./, '').split('.').filter(Boolean);
  if (labels.length < 2) return labels.join('.') || null;
  const multi = MULTI_LABEL_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`),
  );
  return labels.slice(multi ? -3 : -2).join('.');
}

const MULTI_LABEL_SUFFIXES = ['gouv.fr', 'co.uk', 'ac.uk', 'com.tn', 'gov.tn'];

/** Counts independent domains: same site = one domain, first seen order. */
export function countIndependentSources(urls: string[]): { count: number; domains: string[] } {
  const domains: string[] = [];
  for (const url of urls) {
    const domain = domainOf(url);
    if (domain && !domains.includes(domain)) domains.push(domain);
  }
  return { count: domains.length, domains };
}
