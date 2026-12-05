// The deployed-check script (scripts/curl-check.mjs): its pure helpers.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

interface Script {
  shellSplit(line: string): string[];
  juryCommands(readme: string): string[];
  bodyProblems(body: string): string[];
  commandProblems(command: string): string[];
  withBase(text: string, base: string): string;
}

const root = join(import.meta.dirname, '../../../..');
const script = (await import(pathToFileURL(join(root, 'scripts/curl-check.mjs')).href)) as Script;
const readme = readFileSync(join(root, 'README.md'), 'utf-8');
const ESC = String.fromCharCode(27);

describe('shellSplit', () => {
  it('splits like a shell: spaces, double and single quotes', () => {
    expect(script.shellSplit(`curl -s --data-urlencode "texte=l'étude de 2023" 'https://x.y/z'`)).toEqual([
      'curl',
      '-s',
      '--data-urlencode',
      "texte=l'étude de 2023",
      'https://x.y/z',
    ]);
  });
  it('refuses an unclosed quote', () => {
    expect(() => script.shellSplit('curl "oops')).toThrow(/Unclosed/);
  });
});

describe('juryCommands', () => {
  const commands = script.juryCommands(readme);
  it('are the README commands: curl-moi ça, then Data Detective', () => {
    expect(commands.length).toBeGreaterThanOrEqual(11);
    expect(commands.every((c) => c.startsWith('curl '))).toBe(true);
    expect(commands.every((c) => /^curl .*https?:\/\/[^/\s]+/.test(c))).toBe(true);
    for (const path of ['/salles', '/visite', '/verifier', '/registre', '/aide', '/api/enquete/regard-webb', '/expo/regard-webb/enquete']) {
      expect(commands.some((c) => c.endsWith(path)), path).toBe(true);
    }
  });
  it('have no trailing comment and no duplicate', () => {
    expect(commands.some((c) => / # /.test(c))).toBe(false);
    expect(new Set(commands).size).toBe(commands.length);
  });
  it('never post a Data Detective decision', () => {
    const text = '## Data Detective\n- `curl -s -X POST https://YOUR-URL/api/enquete/regard-webb/decision`\n- `curl -s https://YOUR-URL/aide`';
    expect(commands.some((c) => c.includes('/decision'))).toBe(false);
    expect(script.juryCommands(text)).toEqual(['curl -s https://YOUR-URL/aide']);
  });
});

describe('bodyProblems', () => {
  it('accepts a plain screen', () => {
    expect(script.bodyProblems('  Bonjour\n  ═══\n')).toEqual([]);
  });
  it('finds an HTML tag, even a placeholder in angle brackets', () => {
    expect(script.bodyProblems('<div>x</div>\n')).toHaveLength(1);
    expect(script.bodyProblems('curl <site>/verifier\n')).toHaveLength(1);
  });
  it('finds a line of 81 columns, and counts accents once', () => {
    expect(script.bodyProblems(`${'é'.repeat(80)}\n`)).toEqual([]);
    expect(script.bodyProblems(`${'é'.repeat(81)}\n`)).toHaveLength(1);
  });
  it('colour codes do not count as columns', () => {
    expect(script.bodyProblems(`${ESC}[1;33m${'x'.repeat(80)}${ESC}[0m\n`)).toEqual([]);
  });
  it('allows the two exceptions: a long bare URL, a complete curl command alone on its line', () => {
    const url = `  https://${'a'.repeat(80)}.example.com/expo/x\n`;
    expect(script.bodyProblems(url)).toEqual([]);
    const post = `  ${ESC}[1mcurl -s --data-urlencode "texte=${'mot '.repeat(30)}" https://x.example.com/verifier${ESC}[0m\n`;
    expect(script.bodyProblems(post)).toEqual([]);
    // Any complete command, GET included: the real host is 52 characters.
    const get = '  curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/expo/interface-invisible\n';
    expect(script.bodyProblems(get)).toEqual([]);
    // ... but a long line that is not a command is still a problem.
    expect(script.bodyProblems(`  ${'a'.repeat(90)} https://x.example.com/salles\n`)).toHaveLength(1);
    expect(script.bodyProblems(`  curl ${'a'.repeat(90)}\n`)).toHaveLength(1);
  });
});

describe('commandProblems', () => {
  it('accepts ASCII commands and flags an accent', () => {
    expect(script.commandProblems('curl -s -d "texte=Le premier iPhone sort en 2007." https://x.y/verifier')).toEqual([]);
    expect(script.commandProblems('curl -s -d "texte=étude" https://x.y/verifier')).toHaveLength(1);
  });
  it('finds no accent in any jury command of the README', () => {
    for (const command of script.juryCommands(readme)) {
      expect(script.commandProblems(command), command).toEqual([]);
    }
  });
});

describe('withBase', () => {
  it('runs the README commands against the given base, whatever host the README names', () => {
    const base = 'http://localhost:3000';
    for (const host of ['https://YOUR-URL', 'https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run']) {
      expect(script.withBase(`curl -sL --max-time 10 ${host}`, base)).toBe(`curl -sL --max-time 10 ${base}`);
      expect(script.withBase(`curl -s ${host}/api/enquete/regard-webb`, base)).toBe(`curl -s ${base}/api/enquete/regard-webb`);
    }
    expect(script.withBase('texte=Une phrase.', base)).toBe('texte=Une phrase.');
  });
});
