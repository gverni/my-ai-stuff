#!/usr/bin/env node
/**
 * Scaffold an Apps Script (clasp) project for a slide deck.
 *
 * node scaffold.mjs --dir <deck-folder> --title "Deck title" \
 *   --access <MYSELF|DOMAIN|ANYONE|ANYONE_ANONYMOUS> \
 *   --execute-as <USER_DEPLOYING|USER_ACCESSING> \
 *   [--timezone Europe/London] [--html <any.html>] [--create]
 *
 * --html: any HTML file. Local css/js/images/fonts are inlined into one
 *         self-contained src/Index.html. --title defaults to its <title>.
 *
 * Never overwrites existing files. With --create, also runs `clasp create`
 * to make the remote project and write .clasp.json (requires `npm run login`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { inlineHtml } from './template/scripts/inline.mjs';

const TEMPLATE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'template');
const ACCESS = ['MYSELF', 'DOMAIN', 'ANYONE', 'ANYONE_ANONYMOUS'];
const EXECUTE_AS = ['USER_DEPLOYING', 'USER_ACCESSING'];

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) continue;
  const next = process.argv[i + 1];
  if (!next || next.startsWith('--')) args[a.slice(2)] = true;
  else { args[a.slice(2)] = next; i++; }
}

function die(m) { console.error(m); process.exit(1); }
if (args.html && !fs.existsSync(args.html)) die(`--html file not found: ${args.html}`);
if (!args.title && args.html) {
  const t = fs.readFileSync(args.html, 'utf8').match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  if (t) args.title = t.replace(/\s+/g, ' ');
}
if (!args.dir || !args.title || args.title === true) die('Required: --dir <folder> --title "<title>" (title can come from --html <title>)');
if (!ACCESS.includes(args.access)) die(`--access must be one of ${ACCESS.join(', ')}`);
if (!EXECUTE_AS.includes(args['execute-as'])) die(`--execute-as must be one of ${EXECUTE_AS.join(', ')}`);
// Apps Script rejects this combination: anonymous visitors have no identity to run as.
if (args.access === 'ANYONE_ANONYMOUS' && args['execute-as'] === 'USER_ACCESSING') {
  die('ANYONE_ANONYMOUS cannot be combined with USER_ACCESSING; use USER_DEPLOYING.');
}

const dir = path.resolve(args.dir);
const name = path.basename(dir).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
const vars = {
  __NAME__: name,
  __TITLE__: String(args.title),
  __ACCESS__: args.access,
  __EXECUTE_AS__: args['execute-as'],
  __TIMEZONE__: args.timezone || 'Europe/London',
};

function copy(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const e of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, e.name), d = path.join(dstDir, e.name);
    if (e.isDirectory()) { copy(s, d); continue; }
    if (fs.existsSync(d)) { console.log(`skip (exists)  ${path.relative(process.cwd(), d)}`); continue; }
    let text = fs.readFileSync(s, 'utf8');
    // Escape the title for the file type: JSON strings vs Apps Script single-quoted strings.
    const esc = d.endsWith('.json') ? (t) => JSON.stringify(t).slice(1, -1)
      : d.endsWith('.gs') ? (t) => t.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
      : (t) => t;
    for (const [k, v] of Object.entries(vars)) text = text.split(k).join(k === '__TITLE__' ? esc(v) : v);
    fs.writeFileSync(d, text);
    console.log(`created        ${path.relative(process.cwd(), d)}`);
  }
}
copy(TEMPLATE, dir);

if (args.html) {
  const dest = path.join(dir, 'src', 'Index.html');
  if (fs.existsSync(dest)) console.log(`skip (exists)  ${path.relative(process.cwd(), dest)}`);
  else {
    const { html, warnings } = inlineHtml(args.html);
    fs.writeFileSync(dest, html);
    console.log(`created        ${path.relative(process.cwd(), dest)} (inlined from ${args.html})`);
    for (const w of warnings) console.warn(`warning: ${w}`);
  }
}

if (args.create) {
  if (fs.existsSync(path.join(dir, '.clasp.json'))) die('.clasp.json already exists; not creating a second remote project.');
  const r = spawnSync('npx', ['clasp', 'create', '--type', 'standalone', '--title', args.title, '--rootDir', 'src'],
    { cwd: dir, stdio: 'inherit' });
  if (r.status !== 0) die('clasp create failed. Run `npm install && npm run login` in the deck folder, then retry.');
}
console.log('\nNext: cd into the deck folder, `npm install`, `npm run login` (once), then `npm run release`.');
