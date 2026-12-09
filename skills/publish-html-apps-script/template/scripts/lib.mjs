import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const STATE_FILE = path.join(ROOT, '.webapp-deployment.json');
export const CLASP_FILE = path.join(ROOT, '.clasp.json');

export function die(msg) { console.error(msg); process.exit(1); }
export function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

export function readState() {
  return fs.existsSync(STATE_FILE) ? readJson(STATE_FILE) : null;
}

export function runClasp(args) {
  const r = spawnSync('npx', ['clasp', ...args], { cwd: ROOT, encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  if (r.error) die(String(r.error));
  if (r.status !== 0) { console.error(out); die(`clasp ${args[0]} failed (exit ${r.status})`); }
  if (out.trim()) process.stdout.write(out);
  return out;
}

// Deployment IDs look like AKfycb...; `clasp deploy` prints "- <id> @<version> - <desc>".
export function parseDeploymentId(output) {
  const m = output.match(/-\s+(AKfycb[\w-]+)\s+@/);
  return m ? m[1] : null;
}

export function webAppUrl(deploymentId) {
  return `https://script.google.com/macros/s/${deploymentId}/exec`;
}
