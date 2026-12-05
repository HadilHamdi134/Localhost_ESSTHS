import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AI_MAX_CHARS,
  AI_SYSTEM_PROMPT,
  askAi,
  cachedAi,
  configuredModel,
  sanitizeClaims,
} from './ai.js';

const TEXT = 'En 2041, on a 100 % raison, preuve nette.';

interface FetchArgs {
  url: string;
  init?: RequestInit;
}

type FetchImpl = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** A fake fetch that records its calls and answers with a JSON body. */
function fakeFetch(body: unknown, calls: FetchArgs[] = []): typeof fetch {
  const impl: FetchImpl = async (input, init) => {
    calls.push({ url: String(input), init });
    return Response.json(body);
  };
  return impl as typeof fetch;
}

const okBody = (claims: unknown) => ({
  choices: [{ message: { content: JSON.stringify({ claims }) } }],
});

const CLAIMS = [
  {
    text: 'En 2041, on a raison.',
    kind: 'forecast',
    toCheck: ['Quelle source pour cette date ?'],
  },
];

describe('askAi', () => {
  it('is off without a key, and never calls the network', async () => {
    const calls: FetchArgs[] = [];
    const ai = await askAi(TEXT, { apiKey: '', fetch: fakeFetch({}, calls) });
    expect(ai).toEqual({ state: 'off', claims: [] });
    expect(calls).toHaveLength(0);
  });

  it('sends one JSON-mode request, the text wrapped as data', async () => {
    const calls: FetchArgs[] = [];
    const ai = await askAi(TEXT, {
      apiKey: 'clé',
      model: 'modèle-json',
      baseUrl: 'https://exemple.test/v1/',
      fetch: fakeFetch(okBody(CLAIMS), calls),
    });
    expect(ai.state).toBe('ok');
    expect(ai.claims).toHaveLength(1);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('https://exemple.test/v1/chat/completions');
    const body = JSON.parse(String(calls[0]?.init?.body)) as {
      model: string;
      response_format: unknown;
      messages: { role: string; content: string }[];
    };
    expect(body.model).toBe('modèle-json');
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(body.messages[0]).toEqual({
      role: 'system',
      content: AI_SYSTEM_PROMPT,
    });
    expect(body.messages[1]?.content).toBe(`<texte>${TEXT}</texte>`);
    expect(calls[0]?.init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('truncates the text to 2,000 characters', async () => {
    const calls: FetchArgs[] = [];
    await askAi('a'.repeat(3_000), {
      apiKey: 'clé',
      model: 'modèle-json',
      fetch: fakeFetch(okBody([]), calls),
    });
    const body = JSON.parse(String(calls[0]?.init?.body)) as {
      messages: { content: string }[];
    };
    const sent = body.messages[1]?.content ?? '';
    expect(sent).toBe(`<texte>${'a'.repeat(AI_MAX_CHARS)}</texte>`);
  });

  it('goes unavailable when Groq answers an error', async () => {
    const errors: string[] = [];
    const impl: FetchImpl = async () => new Response('nope', { status: 429 });
    const ai = await askAi(TEXT, {
      apiKey: 'clé',
      model: 'modèle-json',
      fetch: impl as typeof fetch,
      onError: (message) => errors.push(message),
    });
    expect(ai).toEqual({ state: 'unavailable', claims: [] });
    expect(errors).toEqual(['Réponse IA 429']);
  });

  it('goes unavailable when the content is not the schema', async () => {
    const ai = await askAi(TEXT, {
      apiKey: 'clé',
      model: 'modèle-json',
      fetch: fakeFetch({ choices: [{ message: { content: '{"claims": 3}' } }] }),
    });
    expect(ai.state).toBe('unavailable');
  });

  it('gives up after its timeout, and still answers', async () => {
    const errors: string[] = [];
    const impl: FetchImpl = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        });
      });
    const ai = await askAi(TEXT, {
      apiKey: 'clé',
      model: 'modèle-json',
      fetch: impl as typeof fetch,
      timeoutMs: 20,
      onError: (message) => errors.push(message),
    });
    expect(ai).toEqual({ state: 'unavailable', claims: [] });
    expect(errors).toHaveLength(1);
  });

  it('is unavailable without AI_MODEL, with the reason logged', async () => {
    const errors: string[] = [];
    const ai = await askAi(TEXT, {
      apiKey: 'clé',
      model: '',
      fetch: fakeFetch(okBody(CLAIMS)),
      onError: (message) => errors.push(message),
    });
    expect(ai.state).toBe('unavailable');
    expect(errors).toEqual(['AI_MODEL absent']);
  });
});

describe('sanitizeClaims', () => {
  it('drops the toCheck items that judge truth or give a percentage', () => {
    const claims = sanitizeClaims([
      {
        text: 'Une affirmation.',
        kind: 'fact',
        toCheck: [
          'Cette affirmation est vraie',
          'Un pourcentage (100 %)',
          'Probablement',
          'Une source primaire',
        ],
      },
    ]);
    expect(claims[0]?.toCheck).toEqual(['Une source primaire']);
  });

  it('keeps 8 claims at most, and drops claims left without a toCheck', () => {
    const nine = Array.from({ length: 9 }, (_, index) => ({
      text: `Affirmation ${index + 1}.`,
      kind: 'opinion' as const,
      toCheck: ['Qui parle ?'],
    }));
    expect(sanitizeClaims(nine)).toHaveLength(8);
    const empty = sanitizeClaims([
      { text: 'Rien à vérifier.', kind: 'fact', toCheck: ['C’est faux'] },
    ]);
    expect(empty).toEqual([]);
  });
});

describe('configuredModel', () => {
  it('needs both a key and a model', () => {
    expect(configuredModel({ apiKey: '', model: 'modèle' })).toBeNull();
    expect(configuredModel({ apiKey: 'clé', model: '' })).toBeNull();
    expect(configuredModel({ apiKey: 'clé', model: 'modèle' })).toBe('modèle');
  });
});

describe('cachedAi', () => {
  it('is off when the cache file is missing', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'ai-cache-')), 'absent.json');
    expect(cachedAi('fiable', { cacheFile: file })).toEqual({
      state: 'off',
      claims: [],
    });
  });

  it('reads a demo example from the cache, without any call', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'ai-cache-')), 'cache.json');
    writeFileSync(file, JSON.stringify({ fiable: CLAIMS }));
    const ai = cachedAi('fiable', { cacheFile: file });
    expect(ai.state).toBe('cached');
    expect(ai.claims).toHaveLength(1);
    expect(cachedAi('futur', { cacheFile: file }).claims).toEqual([]);
  });
});
