// Fills src/verificateur/demo-cache.json: the 4 demo examples, analysed once
// by the real AI, so a demo request never calls the network.
// From the repo root: npm run demo:cache -w apps/api (needs AI_API_KEY in .env).
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AiClaim } from '@app/shared';
import { askAi } from '../src/verificateur/ai.js';
import { DEMOS } from '../src/verificateur/demos.js';

const OUT = resolve(
  import.meta.dirname,
  '../src/verificateur/demo-cache.json',
);

async function main(): Promise<void> {
  if (process.env.AI_API_KEY === undefined || process.env.AI_API_KEY === '') {
    console.error('AI_API_KEY manquant : rien à générer.');
    process.exitCode = 1;
    return;
  }
  const cache: Record<string, AiClaim[]> = {};
  for (const demo of DEMOS) {
    // 30 s: a cold 70B model is slower than the 6 s of a live request.
    const ai = await askAi(demo.text, {
      timeoutMs: 30_000,
      onError: (message) => console.error(`${demo.id} : ${message}`),
    });
    if (ai.state !== 'ok') {
      // Never write a partial cache: a demo must not fall back to the network.
      console.error(`${demo.id} : ${ai.state}. Cache non écrit.`);
      process.exitCode = 1;
      return;
    }
    cache[demo.id] = ai.claims;
    console.log(`${demo.id} : ${ai.claims.length} affirmation(s)`);
  }
  writeFileSync(OUT, `${JSON.stringify(cache, null, 2)}\n`, 'utf8');
  console.log(`Écrit ${OUT}`);
}

await main();
