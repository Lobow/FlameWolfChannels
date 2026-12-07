import { ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { app } from 'electron';

const READY_TIMEOUT_MS = 15_000;

/** Maps Node platform names to electron-builder's ${os} macro used in bin folders. */
const OS_DIR: Partial<Record<NodeJS.Platform, string>> = { darwin: 'mac', win32: 'win', linux: 'linux' };

/**
 * Owns the lifecycle of the Go backend: spawns it with a fresh random secret,
 * waits for its readiness handshake on stdout and stops it on quit.
 */
export class BackendProcess {
  /** Per-launch shared secret. Never leaves the main process. */
  readonly token = randomBytes(32).toString('hex');
  private child?: ChildProcessWithoutNullStreams;
  private port?: number;

  get baseUrl(): string {
    if (!this.port) throw new Error('Backend is not running');
    return `http://127.0.0.1:${this.port}`;
  }

  async start(): Promise<void> {
    const binary = this.resolveBinary();
    const child = spawn(binary, [], {
      // Minimal, explicit environment: nothing from the user's shell leaks in.
      env: {
        FWC_API_TOKEN: this.token,
        FWC_DATA_DIR: path.join(app.getPath('userData'), 'data'),
        FWC_HOST: '127.0.0.1',
        FWC_PORT: '0',
        FWC_LOG_LEVEL: app.isPackaged ? 'info' : 'debug',
        ...(process.platform === 'win32' ? { SystemRoot: process.env['SystemRoot'] ?? 'C:\\Windows' } : {}),
      },
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    this.child = child;
    child.stderr.on('data', (chunk: Buffer) => process.stderr.write(`[backend] ${chunk.toString()}`));

    this.port = await new Promise<number>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Backend did not start in time')), READY_TIMEOUT_MS);
      const lines = readline.createInterface({ input: child.stdout });
      lines.on('line', (line) => {
        try {
          const msg = JSON.parse(line) as { event?: string; port?: number };
          if (msg.event === 'ready' && Number.isInteger(msg.port)) {
            clearTimeout(timer);
            resolve(msg.port as number);
          }
        } catch {
          /* ignore non-handshake output */
        }
      });
      child.once('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.once('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Backend exited with code ${code}`));
      });
    });
  }

  /** Graceful stop: closing stdin makes the backend shut down; kill as a fallback. */
  stop(): void {
    const child = this.child;
    if (!child || child.exitCode !== null) return;
    child.stdin.end();
    setTimeout(() => {
      if (child.exitCode === null) child.kill();
    }, 3_000).unref();
  }

  private resolveBinary(): string {
    const exe = process.platform === 'win32' ? 'fwc-backend.exe' : 'fwc-backend';
    const candidates = app.isPackaged
      ? [path.join(process.resourcesPath, 'backend', exe)]
      : [
          path.resolve(__dirname, '../../../backend/bin', `${OS_DIR[process.platform]}-${process.arch}`, exe),
          path.resolve(__dirname, '../../../backend/bin', exe),
        ];
    const found = candidates.find((p) => existsSync(p));
    if (!found) {
      throw new Error(`Backend binary not found. Run "npm run build:backend". Looked in:\n${candidates.join('\n')}`);
    }
    return found;
  }
}
