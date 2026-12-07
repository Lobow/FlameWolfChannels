import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { DESKTOP_BRIDGE, UpdateInfo } from '../bridge/desktop-bridge';
import { I18nService } from '../i18n/i18n.service';
import { ToastService } from './toast.service';

const FIRST_CHECK_DELAY_MS = 5_000;
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const SKIPPED_KEY = 'fwc.update.skippedVersion';

/**
 * Looks for a newer release on GitHub at startup and every few hours, and
 * exposes it to the update pop-up. "Later" hides it until the next start;
 * "Skip this version" hides it until an even newer release appears.
 */
@Injectable({ providedIn: 'root' })
export class UpdateService {
  private readonly bridge = inject(DESKTOP_BRIDGE);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  /** Release shown in the pop-up, or null. */
  readonly available = signal<UpdateInfo | null>(null);
  readonly checking = signal(false);
  private dismissed = new Set<string>();

  /** Starts the periodic check (call once, from the shell). */
  start(destroyRef: DestroyRef): void {
    const first = setTimeout(() => void this.check(), FIRST_CHECK_DELAY_MS);
    const every = setInterval(() => void this.check(), CHECK_INTERVAL_MS);
    destroyRef.onDestroy(() => {
      clearTimeout(first);
      clearInterval(every);
    });
  }

  /**
   * manual: asked from Settings. Always shows the result, even a skipped
   * version, and says so when the app is up to date.
   */
  async check(manual = false): Promise<void> {
    if (this.checking()) return;
    this.checking.set(true);
    try {
      const update = await this.bridge.app.checkForUpdate(manual);
      if (!update) {
        if (manual) this.toast.success(this.i18n.t('update.upToDate'));
        return;
      }
      if (!manual && (this.dismissed.has(update.version) || this.skippedVersion() === update.version)) return;
      this.available.set(update);
    } catch (err) {
      if (manual) this.toast.error(err);
    } finally {
      this.checking.set(false);
    }
  }

  download(): void {
    const update = this.available();
    if (update) void this.bridge.app.openExternal(update.url);
    this.later();
  }

  later(): void {
    const update = this.available();
    if (update) this.dismissed.add(update.version);
    this.available.set(null);
  }

  skip(): void {
    const update = this.available();
    if (update) {
      try {
        localStorage.setItem(SKIPPED_KEY, update.version);
      } catch {
        /* storage unavailable: falls back to "later" */
      }
    }
    this.later();
  }

  private skippedVersion(): string | null {
    try {
      return localStorage.getItem(SKIPPED_KEY);
    } catch {
      return null;
    }
  }
}

/**
 * The "What's new" bullets of the release notes, as plain text (the notes are
 * Markdown written by the release workflow; nothing is rendered as HTML).
 */
export function releaseHighlights(notes: string, max = 12): string[] {
  const lines = notes.split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s+what'?s new/i.test(l.trim()));
  if (start < 0) return [];
  const out: string[] = [];
  for (const line of lines.slice(start + 1)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) break;
    const bullet = /^[-*]\s+(.+)$/.exec(trimmed);
    if (!bullet) continue;
    const text = bullet[1]
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*_`]/g, '')
      .trim();
    if (text) out.push(text);
    if (out.length === max) break;
  }
  return out;
}
