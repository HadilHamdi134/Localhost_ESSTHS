#!/usr/bin/env node
// Deployed check of "curl-moi ça": runs the REAL curl binary with the jury
// commands printed in README.md, against a base URL, and checks every answer.
//
//   node scripts/curl-check.mjs https://your-site.example.com
//   node scripts/curl-check.mjs http://localhost:3000
//
// Works on Windows (curl.exe), macOS and Linux. Writes docs/curl-transcript.txt
// and exits with code 1 if anything fails.
/* global console, process */
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import stringWidth from 'string-width';

const run = promisify(execFile);
const ROOT = join(import.meta.dirname, '..');
const TRANSCRIPT = join(ROOT, 'docs', 'curl-transcript.txt');
const MAX_SECONDS = 10;
const MARKER = '@@curl-check@@';
const CURL = process.platform === 'win32' ? 'curl.exe' : 'curl';

// ---- the commands, straight from the README --------------------------------

/** Splits a command line like a shell would: spaces, "double" and 'single' quotes. */
export function shellSplit(line) {
  const out = [];
  let current = '';
  let quote = null;
  let started = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      if (c === quote) quote = null;
      else if (c === '\\' && quote === '"' && line[i + 1] === '"') current += line[++i];
      else current += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      started = true;
    } else if (/\s/.test(c)) {
      if (started || current) out.push(current);
      current = '';
      started = false;
    } else {
      current += c;
    }
  }
  if (quote) throw new Error(`Unclosed quote in: ${line}`);
  if (started || current) out.push(current);
  return out;
}

/** The jury commands of the README: curl-moi ça, then Data Detective. */
export function juryCommands(readme) {
  const section = (title) => readme.split(`## ${title}`)[1]?.split('\n## ')[0] ?? '';
  const curlMoiCa = section('curl-moi ça')
    .split('\n')
    .filter((l) => l.startsWith('curl '))
    .map((l) => l.split(/\s+#\s/)[0].trim());
  const detective = [...section('Data Detective').matchAll(/`(curl [^`]+)`/g)].map((m) => m[1]);
  const all = [...curlMoiCa, ...detective];
  // A decision is never posted by this script: it would stay in the public journal.
  return [...new Set(all)].filter((c) => !c.includes('/decision'));
}

// ---- the checks ------------------------------------------------------------

const ESC = String.fromCharCode(27);
const stripAnsi = (s) => s.replace(new RegExp(String.raw`${ESC}\[[0-9;]*m`, 'g'), '');
const NON_ASCII = /\P{ASCII}/u;
const HTML_TAG = /<\/?[a-z!][^>]*>/i;
const BARE_URL = /^https?:\/\/\S+$/;
// Exception 2: a complete curl command alone on its line (it still pastes).
const COMMAND_LINE = /^curl .*https?:\/\/\S/;

/** Everything wrong with a body; empty when it is fine. */
export function bodyProblems(body) {
  const found = [];
  if (HTML_TAG.test(body)) found.push('contains an HTML tag');
  body.split('\n').forEach((line, i) => {
    // Colour codes are not text: the exceptions are judged on the plain line.
    const text = stripAnsi(line).replace(/\r$/, '');
    const trimmed = text.trim();
    // The spec's 2 exceptions: a bare URL line, and a complete curl command.
    const bareUrl = BARE_URL.test(trimmed) && trimmed.length > 76;
    const command = COMMAND_LINE.test(trimmed);
    const width = stringWidth(text);
    if (width > 80 && !bareUrl && !command) found.push(`line ${i + 1} is ${width} columns: ${text}`);
  });
  return found;
}

/**
 * The README commands name a host (the deployed one, or YOUR-URL before it is
 * known): whatever it is, the check runs them against the base URL it is given.
 */
export const withBase = (text, base) => text.replace(/https?:\/\/[^/\s"']+/g, base);

/** `curl … https://host/api/…` */
const isApi = (command) => /https?:\/\/[^/\s]+\/api\//.test(command);

/**
 * A jury command must be ASCII: curl.exe on Windows sends its arguments in the
 * console code page, so an accent in `-d "texte=étude"` does not reach the
 * server as UTF-8. The README examples avoid accents for that reason.
 */
export function commandProblems(command) {
  return NON_ASCII.test(command)
    ? ['the command has a non-ASCII character: curl.exe on Windows would not send it as UTF-8']
    : [];
}

async function check(command, base) {
  const args = shellSplit(command)
    .slice(1)
    .map((a) => withBase(a, base));
  const full = [...args, '--max-time', String(MAX_SECONDS), '-w', `\\n${MARKER}%{http_code} %{time_total} %{content_type}`];
  const result = { command, status: '000', seconds: Number.NaN, type: '', body: '', problems: [] };
  let stdout;
  try {
    ({ stdout } = await run(CURL, full, {
      encoding: 'buffer',
      maxBuffer: 10 * 1024 * 1024,
      timeout: (MAX_SECONDS + 5) * 1000,
    }));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`${CURL} was not found: install curl first.`);
    const detail = error.stderr?.toString('utf8').trim();
    result.problems.push(`curl failed (exit ${error.code ?? '?'})${detail ? `: ${detail}` : ''}`);
    return result;
  }
  const text = stdout.toString('utf8');
  const at = text.lastIndexOf(`\n${MARKER}`);
  if (at < 0) {
    result.problems.push('curl printed no status line');
    return result;
  }
  const [status, seconds, ...type] = text.slice(at + 1 + MARKER.length).trim().split(' ');
  result.body = text.slice(0, at);
  result.status = status;
  result.seconds = Number(seconds);
  result.type = type.join(' ');
  result.problems.push(...commandProblems(command));
  if (status !== '200') result.problems.push(`status ${status}, expected 200`);
  if (!(result.seconds < MAX_SECONDS)) result.problems.push(`took ${seconds} s, limit ${MAX_SECONDS} s`);
  if (isApi(command)) {
    // /api/... answers JSON: one long line is normal, so no column check.
    if (!result.type.startsWith('application/json')) {
      result.problems.push(`content type "${result.type}", expected application/json`);
    }
    try {
      JSON.parse(result.body);
    } catch {
      result.problems.push('the body is not valid JSON');
    }
    if (HTML_TAG.test(result.body)) result.problems.push('contains an HTML tag');
    return result;
  }
  if (!result.type.startsWith('text/plain')) result.problems.push(`content type "${result.type}", expected text/plain`);
  result.problems.push(...bodyProblems(result.body));
  return result;
}

// ---- main ------------------------------------------------------------------

async function main() {
  const given = process.argv[2];
  if (!given || !/^https?:\/\/[^/\s]+$/.test(given.replace(/\/+$/, ''))) {
    console.error('Usage: node scripts/curl-check.mjs <base-url>   e.g. https://your-site.example.com');
    return 2;
  }
  const base = given.replace(/\/+$/, '');
  const commands = juryCommands(readFileSync(join(ROOT, 'README.md'), 'utf8'));
  if (commands.length < 8) {
    console.error(`Only ${commands.length} jury commands found in README.md: is it up to date?`);
    return 2;
  }

  const version = (await run(CURL, ['--version']).catch(() => ({ stdout: '' }))).stdout.split('\n')[0];
  const lines = [
    'curl-moi ça · deployed check',
    `Date    : ${new Date().toISOString()}`,
    `Site    : ${base}`,
    `Client  : ${version || CURL}`,
    `Limits  : status 200, under ${MAX_SECONDS} s, no HTML tag, 80 columns (exceptions: a bare URL line, a complete curl command alone on its line)`,
    'Bodies below are shown without ANSI colour codes.',
    '',
  ];
  const results = [];
  for (const command of commands) {
    const r = await check(command, base);
    results.push(r);
    const ok = r.problems.length === 0;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${r.status} ${Number.isNaN(r.seconds) ? '  -  ' : `${r.seconds.toFixed(2)}s`}  ${withBase(command, base)}`);
    for (const p of r.problems) console.log(`       - ${p}`);
    lines.push(
      '='.repeat(80),
      `$ ${withBase(command, base)}`,
      `HTTP ${r.status} · ${Number.isNaN(r.seconds) ? 'no time' : `${r.seconds.toFixed(3)} s`} · ${r.type || 'no content type'} · ${ok ? 'OK' : 'FAIL'}`,
      ...r.problems.map((p) => `  ! ${p}`),
      '-'.repeat(80),
      stripAnsi(r.body).trimEnd(),
      '',
    );
  }

  const failed = results.filter((r) => r.problems.length > 0);
  lines.push('='.repeat(80), 'SUMMARY');
  for (const r of results) {
    lines.push(`${r.problems.length === 0 ? 'OK  ' : 'FAIL'}  ${withBase(r.command, base)}`);
  }
  lines.push('', failed.length === 0 ? `All ${results.length} commands OK.` : `${failed.length} of ${results.length} commands FAILED.`);
  const posted = results.some((r) => r.command.includes('/verifier') && r.status === '200');
  const reminder = 'Houssem : vider le registre avant le jury (le POST /verifier y a ajouté une entrée réelle).';
  if (posted) lines.push('', reminder);
  writeFileSync(TRANSCRIPT, `${lines.join('\n')}\n`, 'utf8');

  console.log('');
  console.log(failed.length === 0 ? `All ${results.length} commands OK.` : `${failed.length} of ${results.length} commands FAILED.`);
  console.log(`Transcript: ${TRANSCRIPT}`);
  if (posted) console.log(reminder);
  return failed.length === 0 ? 0 : 1;
}

// Run only as a script, so the helpers can be imported by tests.
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().then(
    (code) => process.exit(code),
    (error) => {
      console.error(error.message);
      process.exit(1);
    },
  );
}
