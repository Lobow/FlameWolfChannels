#!/usr/bin/env node
/**
 * Development loop: builds the backend + Electron shell, starts `ng serve`
 * and launches Electron pointing at the dev server.
 */
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEV_URL = 'http://localhost:4200';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = [];

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32', ...opts });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function start(cmd, args, opts = {}) {
  const child = spawn(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32', ...opts });
  children.push(child);
  return child;
}

async function waitFor(url, timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function shutdown(code = 0) {
  for (const c of children) c.kill();
  process.exit(code);
}
process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());

run(process.execPath, [path.join(root, 'scripts/build-backend.mjs')]);
run(npm, ['run', 'build'], { cwd: path.join(root, 'desktop') });
start(npm, ['start', '--', '--port', '4200'], { cwd: path.join(root, 'frontend') });
await waitFor(DEV_URL);
const electron = start(npm, ['start'], {
  cwd: path.join(root, 'desktop'),
  env: { ...process.env, FWC_DEV_SERVER_URL: DEV_URL },
});
electron.on('exit', (code) => shutdown(code ?? 0));
