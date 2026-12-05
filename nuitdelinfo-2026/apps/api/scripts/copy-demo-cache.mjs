/* global console */
// tsc does not copy JSON files: the demo cache must sit next to the built
// routes, or a deployed demo would silently lose its AI assistance.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const from = resolve(
  import.meta.dirname,
  '../src/verificateur/demo-cache.json',
);
const to = resolve(import.meta.dirname, '../dist/verificateur/demo-cache.json');

if (!existsSync(from)) {
  console.warn('demo-cache.json absent : les exemples n’auront pas d’IA.');
} else {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}
