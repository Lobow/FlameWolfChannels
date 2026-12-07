#!/usr/bin/env node
/**
 * Cross-compiles the Go backend into backend/bin/<os>-<arch>/ using the
 * folder names electron-builder expects (${os}-${arch}).
 *
 *   node scripts/build-backend.mjs                     # host platform only
 *   node scripts/build-backend.mjs --targets linux-x64,win-x64,mac-arm64
 *   node scripts/build-backend.mjs --all
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backendDir = path.join(root, 'backend');
const go = process.env.GO ?? 'go';

const GOOS = { linux: 'linux', win: 'windows', mac: 'darwin' };
const GOARCH = { x64: 'amd64', arm64: 'arm64' };
const HOST_OS = { linux: 'linux', win32: 'win', darwin: 'mac' }[process.platform];
const ALL = ['linux-x64', 'linux-arm64', 'win-x64', 'win-arm64', 'mac-x64', 'mac-arm64'];

function parseTargets(argv) {
  if (argv.includes('--all')) return ALL;
  const i = argv.indexOf('--targets');
  if (i >= 0 && argv[i + 1]) return argv[i + 1].split(',').map((t) => t.trim());
  return [`${HOST_OS}-${process.arch}`];
}

for (const target of parseTargets(process.argv.slice(2))) {
  const [os, arch] = target.split('-');
  if (!GOOS[os] || !GOARCH[arch]) {
    console.error(`Unknown target "${target}". Valid: ${ALL.join(', ')}`);
    process.exit(1);
  }
  const outDir = path.join(backendDir, 'bin', target);
  mkdirSync(outDir, { recursive: true });
  const output = path.join(outDir, os === 'win' ? 'fwc-backend.exe' : 'fwc-backend');
  console.log(`→ go build ${target} → ${path.relative(root, output)}`);

  const result = spawnSync(
    go,
    ['build', '-trimpath', '-ldflags', '-s -w', '-o', output, './cmd/server'],
    {
      cwd: backendDir,
      stdio: 'inherit',
      env: { ...process.env, CGO_ENABLED: '0', GOOS: GOOS[os], GOARCH: GOARCH[arch] },
    },
  );
  if (result.error?.code === 'ENOENT') {
    console.error('Go toolchain not found. Install Go >= 1.24 (https://go.dev/dl) or set GO=/path/to/go.');
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
