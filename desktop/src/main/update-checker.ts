import { app } from 'electron';
import { UpdateInfo } from '../shared/ipc-contract';

/** Public releases of the project; the request carries no user data. */
const LATEST_RELEASE_API = 'https://api.github.com/repos/Lobow/FlameWolfChannels/releases/latest';
const RELEASES_PAGE = 'https://github.com/Lobow/FlameWolfChannels/releases/';
const TIMEOUT_MS = 10_000;
/** GitHub allows 60 anonymous API calls per hour; never get close to it. */
const CACHE_MS = 30 * 60 * 1000;
const MAX_NOTES_CHARS = 20_000;

let cache: { at: number; result: UpdateInfo | null } | undefined;

/**
 * Returns the latest GitHub release when it is newer than the running app,
 * otherwise null. Network or API problems also give null: an update check
 * must never get in the user's way.
 */
export async function checkForUpdate(force = false): Promise<UpdateInfo | null> {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.result;
  const result = await fetchLatest().catch(() => null);
  cache = { at: Date.now(), result };
  return result;
}

async function fetchLatest(): Promise<UpdateInfo | null> {
  const res = await fetch(LATEST_RELEASE_API, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': `FlameWolfChannels/${app.getVersion()}`,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const release = (await res.json()) as Record<string, unknown>;
  if (release['draft'] === true || release['prerelease'] === true) return null;

  const version = parseVersion(release['tag_name']);
  const current = parseVersion(app.getVersion());
  if (!version || !current || compareVersions(version, current) <= 0) return null;

  // Only ever hand the UI a link to this project's releases page.
  const htmlUrl = typeof release['html_url'] === 'string' ? release['html_url'] : '';
  const url = htmlUrl.startsWith(RELEASES_PAGE) ? htmlUrl : RELEASES_PAGE + 'latest';
  const notes = typeof release['body'] === 'string' ? release['body'].slice(0, MAX_NOTES_CHARS) : '';
  const publishedAt = typeof release['published_at'] === 'string' ? release['published_at'] : '';
  return { version: version.join('.'), currentVersion: current.join('.'), url, notes, publishedAt };
}

/** "v1.2.3" / "1.2.3" → [1, 2, 3]; anything else → null. */
export function parseVersion(raw: unknown): [number, number, number] | null {
  if (typeof raw !== 'string') return null;
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(raw.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function compareVersions(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}
