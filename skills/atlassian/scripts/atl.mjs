#!/usr/bin/env node
// Small Atlassian Cloud (Jira + Confluence) CLI. No dependencies, Node 18+.
// Credentials: env vars ATLASSIAN_SITE / ATLASSIAN_EMAIL / ATLASSIAN_API_TOKEN,
// otherwise the config file (default ~/.config/atlassian/credentials.json, mode 600).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

const CONFIG_PATH =
  process.env.ATLASSIAN_CONFIG || path.join(os.homedir(), '.config', 'atlassian', 'credentials.json');

const EXIT_NOT_CONFIGURED = 2;
const EXIT_AUTH = 3;

// ---------- args ----------
function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) flags[key] = true;
      else { flags[key] = next; i++; }
    } else pos.push(a);
  }
  return { pos, flags };
}

// ---------- config ----------
function normaliseSite(site) {
  if (!site) return site;
  let s = site.trim();
  if (!/^https?:\/\//.test(s)) s = 'https://' + s;
  const u = new URL(s);
  return `${u.protocol}//${u.host}`;
}

function readConfigFile() {
  try { return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')); } catch { return {}; }
}

function loadConfig() {
  const file = readConfigFile();
  const cfg = {
    site: normaliseSite(process.env.ATLASSIAN_SITE || file.site),
    email: process.env.ATLASSIAN_EMAIL || file.email,
    token: process.env.ATLASSIAN_API_TOKEN || file.token,
  };
  const missing = ['site', 'email', 'token'].filter((k) => !cfg[k]);
  if (missing.length) {
    console.error(`NOT_CONFIGURED: missing ${missing.join(', ')}. Run: atl.mjs setup`);
    process.exit(EXIT_NOT_CONFIGURED);
  }
  return cfg;
}

function saveConfig(cfg) {
  fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true, mode: 0o700 });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2) + '\n', { mode: 0o600 });
  fs.chmodSync(CONFIG_PATH, 0o600);
}

// ---------- http ----------
async function request(cfg, method, p, body) {
  const url = p.startsWith('http') ? p : cfg.site + (p.startsWith('/') ? p : '/' + p);
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${cfg.email}:${cfg.token}`).toString('base64'),
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = typeof data === 'string' ? data.slice(0, 500) : JSON.stringify(data).slice(0, 1000);
    console.error(`HTTP ${res.status} ${method} ${url}\n${msg}`);
    if (res.status === 401 || res.status === 403) {
      console.error('AUTH_ERROR: check the email, the API token, or your permissions on this item.');
      process.exit(EXIT_AUTH);
    }
    process.exit(1);
  }
  return data;
}
const get = (cfg, p, query) => request(cfg, 'GET', query ? `${p}?${new URLSearchParams(query)}` : p);

// ---------- text conversion ----------
// Atlassian Document Format (Jira rich text) -> readable plain text / light markdown.
function adfToText(node, depth = 0) {
  if (!node) return '';
  if (Array.isArray(node)) return node.map((n) => adfToText(n, depth)).join('');
  const kids = (sep = '') => (node.content || []).map((c) => adfToText(c, depth)).join(sep);
  switch (node.type) {
    case 'doc': return kids().replace(/\n{3,}/g, '\n\n').trim();
    case 'text': {
      let t = node.text || '';
      for (const m of node.marks || []) {
        if (m.type === 'code') t = '`' + t + '`';
        else if (m.type === 'strong') t = '**' + t + '**';
        else if (m.type === 'link' && m.attrs?.href) t = `[${t}](${m.attrs.href})`;
      }
      return t;
    }
    case 'paragraph': return kids() + '\n';
    case 'heading': return '#'.repeat(node.attrs?.level || 2) + ' ' + kids() + '\n';
    case 'hardBreak': return '\n';
    case 'bulletList':
    case 'orderedList': {
      const ordered = node.type === 'orderedList';
      return (node.content || []).map((li, i) => {
        const prefix = '  '.repeat(depth) + (ordered ? `${i + 1}. ` : '- ');
        const inner = (li.content || []).map((c) =>
          ['bulletList', 'orderedList'].includes(c.type) ? adfToText(c, depth + 1) : adfToText(c, depth)
        ).join('');
        return prefix + inner.trimStart();
      }).join('') + (depth === 0 ? '\n' : '');
    }
    case 'codeBlock': return '```' + (node.attrs?.language || '') + '\n' + kids() + '\n```\n';
    case 'blockquote': return kids().split('\n').map((l) => (l ? '> ' + l : l)).join('\n');
    case 'mention': return node.attrs?.text || '@user';
    case 'inlineCard':
    case 'blockCard': return node.attrs?.url || '';
    case 'emoji': return node.attrs?.text || '';
    case 'rule': return '---\n';
    case 'table': return kids() + '\n';
    case 'tableRow': return '| ' + (node.content || []).map((c) => adfToText(c, depth).replace(/\n+/g, ' ').trim()).join(' | ') + ' |\n';
    default: return kids();
  }
}

function decodeEntities(s = '') {
  return s
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');
}

// Confluence storage format (XHTML) -> plain text.
function htmlToText(html = '') {
  const inline = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return decodeEntities(
    html
      .replace(/<ac:parameter[^>]*>.*?<\/ac:parameter>/gs, '')
      // one table row per line: | cell | cell |
      .replace(/<tr[^>]*>(.*?)<\/tr>/gs, (_, row) =>
        '\n| ' + [...row.matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/gs)].map((c) => inline(c[1])).join(' | ') + ' |')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<h([1-6])[^>]*>/gi, (_, n) => '\n' + '#'.repeat(+n) + ' ')
      .replace(/<li[^>]*>/gi, '\n- ')
      .replace(/<\/(p|h[1-6]|div|ul|ol|table|ac:structured-macro)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  ).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ---------- id extraction from URLs ----------
function issueKeyFrom(s) {
  const m = String(s).match(/[A-Z][A-Z0-9_]+-\d+/);
  if (!m) fail(`Cannot find an issue key in "${s}"`);
  return m[0];
}
function pageIdFrom(s) {
  const m = String(s).match(/pages\/(\d+)/) || String(s).match(/pageId=(\d+)/) || String(s).match(/^(\d+)$/);
  if (!m) fail(`Cannot find a Confluence page id in "${s}". Use the numeric id or a /pages/<id>/ URL.`);
  return m[1];
}
function boardIdFrom(s) {
  const m = String(s).match(/boards\/(\d+)/) || String(s).match(/rapidView=(\d+)/) || String(s).match(/^(\d+)$/);
  if (!m) fail(`Cannot find a board id in "${s}"`);
  return m[1];
}
function fail(msg) { console.error(msg); process.exit(1); }

// ---------- output helpers ----------
const name = (u) => (u && u.displayName) || '-';
const day = (d) => (d ? d.slice(0, 10) : '-');
function printIssueRows(issues) {
  if (!issues.length) { console.log('(no issues)'); return; }
  for (const i of issues) {
    const f = i.fields;
    console.log([i.key, f.status?.name, f.issuetype?.name, name(f.assignee), day(f.updated), f.summary].join(' | '));
  }
}

// ---------- prompts ----------
function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => { if (s.startsWith(question)) process.stdout.write(question); };
    }
    rl.question(question, (a) => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(a.trim()); });
  });
}

// ---------- commands ----------
const commands = {
  async setup({ flags }) {
    const existing = readConfigFile();
    let site = flags.site || existing.site;
    let email = flags.email || existing.email;
    let token = flags['token-env'] ? process.env[flags['token-env']] : undefined;
    if (flags['token-env'] && !token) fail(`Env var ${flags['token-env']} is empty or not set.`);

    const interactive = process.stdin.isTTY;
    if (!site) site = interactive ? await ask('Atlassian site (e.g. your-company.atlassian.net): ') : '';
    if (!email) email = interactive ? await ask('Atlassian account email: ') : '';
    if (!token) {
      if (!interactive) fail('No token. Pass --token-env <VAR> or run setup in an interactive terminal.');
      console.log('Create a token at https://id.atlassian.com/manage-profile/security/api-tokens ("Create API token").');
      token = await ask('API token (input hidden): ', { hidden: true });
    }
    if (!site || !email || !token) fail('Site, email and token are all required.');

    const cfg = { site: normaliseSite(site), email, token };
    const me = await get(cfg, '/rest/api/3/myself');
    saveConfig(cfg);
    console.log(`OK: authenticated as ${me.displayName} <${me.emailAddress || email}> on ${cfg.site}`);
    console.log(`Saved to ${CONFIG_PATH} (mode 600).`);
  },

  async whoami() {
    const cfg = loadConfig();
    const me = await get(cfg, '/rest/api/3/myself');
    console.log(`${me.displayName} <${me.emailAddress || cfg.email}> on ${cfg.site}`);
  },

  async issue({ pos, flags }) {
    const cfg = loadConfig();
    const key = issueKeyFrom(pos[0] || fail('Usage: issue <KEY|URL> [--comments] [--json]'));
    const data = await get(cfg, `/rest/api/3/issue/${key}`, {
      fields: 'summary,status,issuetype,priority,assignee,reporter,created,updated,labels,parent,issuelinks,description,comment',
    });
    if (flags.json) return console.log(JSON.stringify(data, null, 2));
    const f = data.fields;
    console.log(`${data.key}: ${f.summary}`);
    console.log(`URL: ${cfg.site}/browse/${data.key}`);
    console.log(`Type: ${f.issuetype?.name} | Status: ${f.status?.name} | Priority: ${f.priority?.name || '-'}`);
    console.log(`Assignee: ${name(f.assignee)} | Reporter: ${name(f.reporter)}`);
    console.log(`Created: ${day(f.created)} | Updated: ${day(f.updated)}`);
    if (f.parent) console.log(`Parent: ${f.parent.key} ${f.parent.fields?.summary || ''}`);
    if (f.labels?.length) console.log(`Labels: ${f.labels.join(', ')}`);
    for (const l of f.issuelinks || []) {
      const other = l.outwardIssue || l.inwardIssue;
      const rel = l.outwardIssue ? l.type.outward : l.type.inward;
      console.log(`Link: ${rel} ${other.key} (${other.fields?.status?.name}) ${other.fields?.summary}`);
    }
    console.log('\n--- Description ---\n' + (adfToText(f.description) || '(empty)'));
    const comments = f.comment?.comments || [];
    if (flags.comments) {
      for (const c of comments) console.log(`\n--- Comment by ${name(c.author)} on ${day(c.created)} ---\n${adfToText(c.body)}`);
    } else if (comments.length) {
      console.log(`\n(${comments.length} comments, add --comments to show them)`);
    }
  },

  async jql({ pos, flags }) {
    const cfg = loadConfig();
    const jql = pos.join(' ') || fail('Usage: jql "<JQL>" [--max N] [--json]');
    const data = await get(cfg, '/rest/api/3/search/jql', {
      jql,
      fields: flags.fields || 'summary,status,issuetype,assignee,updated',
      maxResults: flags.max || '50',
    });
    if (flags.json) return console.log(JSON.stringify(data, null, 2));
    printIssueRows(data.issues || []);
    if (data.nextPageToken) console.log('(more results exist, raise --max or narrow the query)');
  },

  async boards({ flags }) {
    const cfg = loadConfig();
    const q = { maxResults: '50' };
    if (flags.project) q.projectKeyOrId = flags.project;
    if (flags.name) q.name = flags.name;
    const data = await get(cfg, '/rest/agile/1.0/board', q);
    for (const b of data.values || []) {
      console.log([b.id, b.type, b.name, b.location?.projectKey || '-'].join(' | '));
    }
    if (!data.values?.length) console.log('(no boards)');
  },

  async board({ pos, flags }) {
    const cfg = loadConfig();
    const id = boardIdFrom(pos[0] || fail('Usage: board <ID|URL> [--jql "..."] [--sprint] [--max N]'));
    if (flags.sprint) {
      const sprints = await get(cfg, `/rest/agile/1.0/board/${id}/sprint`, { state: 'active' });
      const s = sprints.values?.[0];
      if (!s) { console.log('(no active sprint)'); return; }
      console.log(`Active sprint: ${s.name} (${day(s.startDate)} to ${day(s.endDate)})`);
      const data = await get(cfg, `/rest/agile/1.0/sprint/${s.id}/issue`, {
        maxResults: flags.max || '100', fields: 'summary,status,issuetype,assignee,updated', ...(flags.jql ? { jql: flags.jql } : {}),
      });
      return printIssueRows(data.issues || []);
    }
    const data = await get(cfg, `/rest/agile/1.0/board/${id}/issue`, {
      maxResults: flags.max || '50', fields: 'summary,status,issuetype,assignee,updated', ...(flags.jql ? { jql: flags.jql } : {}),
    });
    printIssueRows(data.issues || []);
  },

  async 'cf-search'({ pos, flags }) {
    const cfg = loadConfig();
    const input = pos.join(' ') || fail('Usage: cf-search "<words>" [--space KEY] [--cql] [--max N]');
    let cql = flags.cql ? input : `text ~ "${input.replace(/"/g, '\\"')}" AND type in (page, blogpost)`;
    if (flags.space && !flags.cql) cql += ` AND space = "${flags.space}"`;
    if (!flags.cql) cql += ' ORDER BY lastmodified DESC';
    const data = await get(cfg, '/wiki/rest/api/search', { cql, limit: flags.max || '25' });
    if (flags.json) return console.log(JSON.stringify(data, null, 2));
    for (const r of data.results || []) {
      const c = r.content || {};
      const excerpt = decodeEntities(r.excerpt || '').replace(/@@@(end)?hl@@@/g, '').replace(/\s+/g, ' ').slice(0, 160);
      console.log(`${c.id || '-'} | ${r.resultGlobalContainer?.title || '-'} | ${day(r.lastModified)} | ${r.title}`);
      console.log(`   ${cfg.site}/wiki${r.url}`);
      if (excerpt) console.log(`   ${excerpt}`);
    }
    if (!data.results?.length) console.log('(no results)');
  },

  async page({ pos, flags }) {
    const cfg = loadConfig();
    const id = pageIdFrom(pos[0] || fail('Usage: page <ID|URL> [--json]'));
    const p = await get(cfg, `/wiki/api/v2/pages/${id}`, { 'body-format': 'storage' });
    if (flags.json) return console.log(JSON.stringify(p, null, 2));
    console.log(`${p.title}`);
    console.log(`URL: ${cfg.site}/wiki${p._links?.webui || ''}`);
    console.log(`Page id: ${p.id} | Space id: ${p.spaceId} | Version: ${p.version?.number} | Updated: ${day(p.version?.createdAt)}`);
    console.log('\n' + htmlToText(p.body?.storage?.value));
  },

  async api({ pos, flags }) {
    const cfg = loadConfig();
    const [method, p] = pos;
    if (!method || !p) fail('Usage: api <GET|POST|PUT|DELETE> <path> [--data \'<json>\']');
    const data = await request(cfg, method.toUpperCase(), p, flags.data);
    console.log(typeof data === 'string' ? data : JSON.stringify(data, null, 2));
  },
};

const HELP = `Usage: atl.mjs <command> [args]
  setup [--site S] [--email E] [--token-env VAR]   Save and verify credentials
  whoami                                           Check the saved credentials
  issue <KEY|URL> [--comments] [--json]            Show a Jira issue
  jql "<JQL>" [--max N] [--fields a,b] [--json]    Search Jira issues
  boards [--project KEY] [--name text]             List Jira boards
  board <ID|URL> [--sprint] [--jql "..."]          Issues on a board (or its active sprint)
  cf-search "<words>" [--space KEY] [--cql] [--max N]  Search Confluence
  page <ID|URL> [--json]                           Read a Confluence page
  api <METHOD> <path> [--data '<json>']            Raw REST call (Jira or /wiki/...)
Config: ${CONFIG_PATH}`;

const { pos, flags } = parseArgs(process.argv.slice(2));
const cmd = pos.shift();
if (!cmd || cmd === 'help' || flags.help) { console.log(HELP); process.exit(0); }
if (!commands[cmd]) fail(`Unknown command "${cmd}".\n\n${HELP}`);
commands[cmd]({ pos, flags }).catch((e) => fail(e.stack || String(e)));
