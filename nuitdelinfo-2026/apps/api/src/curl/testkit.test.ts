import { describe, expect, it } from 'vitest';
import {
  HOST_SPEC,
  HOST_45,
  HOST_52,
  commandsOf,
  isCommandLine,
  parseCurl,
  problems,
  shellSplit,
} from './testkit.js';

describe('the example hosts', () => {
  it('are 39, 45 and 52 characters long (52 is the real deployed host)', () => {
    expect(HOST_SPEC.length).toBe(39);
    expect(HOST_45.length).toBe(45);
    expect(HOST_52.length).toBe(52);
  });
});

describe('problems (the guard of every screen test)', () => {
  it('accepts a clean screen', () => {
    expect(problems('  une ligne\n  curl -s https://x.example/salles\n')).toEqual([]);
  });

  it.each([
    ['a missing final newline', 'abc'],
    ['an HTML tag', 'a <b>gras</b>\n'],
    ['a tab', 'a\tb\n'],
    ['a trailing space', 'abc \n'],
    ['an emoji', 'abc 🙂\n'],
    ['a wide character', 'abc 世界\n'],
    ['a decomposed accent', 'e\u0301\n'],
    ['a line over 80 columns', `${'x '.repeat(41)}y\n`],
  ])('flags %s', (_name, text) => {
    expect(problems(text).length).toBeGreaterThan(0);
  });

  it('allows only the two exceptions past 80 columns', () => {
    const url = `https://example.org/${'a'.repeat(70)}`;
    expect(problems(`    ${url}\n`)).toEqual([]);
    // Exception 2: ANY complete curl command alone on its line, POST or GET.
    const post = `  curl -s -d "texte=${'a'.repeat(40)}" https://${'h'.repeat(40)}/verifier`;
    expect(problems(`${post}\n`)).toEqual([]);
    const get = `  curl -s ${HOST_52}/expo/interface-invisible`;
    expect(get.length).toBeGreaterThan(80);
    expect(problems(`${get}\n`)).toEqual([]);
    expect(problems(`  \u001b[1mcurl -s ${HOST_52}/expo/interface-invisible\u001b[0m\n`)).toEqual([]);
    // Nothing else: long text, a "curl" line with no address, a label, a sentence.
    for (const other of [
      `  ${'mot '.repeat(25)}${HOST_52}/salles`,
      `  curl ${'a'.repeat(90)}`,
      `  # curl -s ${HOST_52}${'/x'.repeat(30)}`,
      `  Voir curl -s ${HOST_52}/expo/interface-invisible`,
    ]) {
      expect(problems(`${other}\n`).length, other).toBeGreaterThan(0);
    }
  });

  it('knows a command line once trimmed', () => {
    expect(isCommandLine('   curl -s https://x.y/z')).toBe(true);
    expect(isCommandLine('curl -s http://localhost:3000/salles')).toBe(true);
    expect(isCommandLine('curl -s')).toBe(false);
    expect(isCommandLine('# curl -s https://x.y')).toBe(false);
  });
});

describe('curl parsing', () => {
  it('splits like a shell', () => {
    expect(shellSplit(`curl -s -d "texte=a b c" 'http://x/y'`)).toEqual([
      'curl',
      '-s',
      '-d',
      'texte=a b c',
      'http://x/y',
    ]);
  });

  it('reads GET and POST commands, with the printed host', () => {
    expect(parseCurl(`curl -s ${HOST_SPEC}/salles`)).toEqual({
      method: 'GET',
      url: `${HOST_SPEC}/salles`,
      body: null,
    });
    expect(parseCurl(`curl -s -d "texte=Bonjour à tous" -d mode=futur ${HOST_SPEC}/verifier`)).toEqual({
      method: 'POST',
      url: `${HOST_SPEC}/verifier`,
      body: 'texte=Bonjour à tous&mode=futur',
    });
    expect(parseCurl(`curl -s --data-urlencode "texte=a & b + c" ${HOST_SPEC}/verifier`).body).toBe(
      'texte=a%20%26%20b%20%2B%20c',
    );
    expect(parseCurl(`curl -s "${HOST_SPEC}/salles?nocolor=1"`).url).toBe(`${HOST_SPEC}/salles?nocolor=1`);
  });

  it('refuses an option it does not know, so a screen cannot print one unseen', () => {
    expect(() => parseCurl(`curl -L ${HOST_SPEC}/`)).toThrow(/unknown curl option/);
    expect(() => parseCurl('wget x')).toThrow(/not a curl command/);
  });

  it('collects the curl lines of a screen, framed or not', () => {
    const text = `  # x\n  curl -s a\n  │  curl -s b\n  autre\n`;
    expect(commandsOf(text)).toEqual(['curl -s a', 'curl -s b']);
  });
});
