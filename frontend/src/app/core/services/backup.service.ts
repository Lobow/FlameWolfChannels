import { inject, Injectable } from '@angular/core';
import { DESKTOP_BRIDGE } from '../bridge/desktop-bridge';
import { I18nService } from '../i18n/i18n.service';
import { BackupRepository } from '../repositories/repositories';
import { SettingsStore } from '../state/settings.store';
import { WorkspaceStore } from '../state/workspace.store';
import { ConfirmService } from './confirm.service';
import { ToastService } from './toast.service';

/** Same cap as the desktop proxy and the backend (pictures make files large). */
const MAX_BACKUP_BYTES = 32 * 1024 * 1024;
const BACKUP_FORMAT = 'flame-wolf-channels-backup';

/** Accepted by <input type="file"> when picking a backup. */
export const BACKUP_ACCEPT = '.json,application/json';

/**
 * Exports the whole configuration (settings, accounts with pictures, web apps)
 * to a JSON file and imports it back. Sign-ins never leave the computer:
 * sessions, cookies and passwords are not part of the file.
 */
@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly repo = inject(BackupRepository);
  private readonly bridge = inject(DESKTOP_BRIDGE);
  private readonly workspace = inject(WorkspaceStore);
  private readonly settings = inject(SettingsStore);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  async exportToFile(): Promise<void> {
    try {
      const backup = await this.repo.export();
      const date = new Date().toISOString().slice(0, 10);
      const result = await this.bridge.backup.save(`flame-wolf-channels-${date}.json`, JSON.stringify(backup, null, 2));
      if (result === 'saved') this.toast.success(this.i18n.t('backup.exported'));
    } catch (err) {
      this.toast.error(err);
    }
  }

  /** Replaces the configuration with the file's content (after confirmation when there is something to lose). */
  async importFile(file: File): Promise<void> {
    const { i18n } = this;
    if (file.size > MAX_BACKUP_BYTES) {
      this.toast.error(null, i18n.t('backup.tooBig'));
      return;
    }
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      data = null;
    }
    if (!isBackup(data)) {
      this.toast.error(null, i18n.t('backup.invalidFile'));
      return;
    }
    if (this.workspace.accounts().length) {
      const ok = await this.confirm.ask(i18n.t('backup.replaceTitle'), i18n.t('backup.replaceMessage'), {
        confirmLabel: i18n.t('backup.replaceConfirm'),
        danger: true,
      });
      if (!ok) return;
    }
    try {
      const result = await this.repo.import(data);
      // Destroy every web view first, then wipe the sessions nothing uses anymore.
      this.workspace.reset();
      await this.bridge.sessions.purge(result.purgedPartitions);
      await this.settings.load();
      await this.workspace.load(!(this.settings.settings()?.lazyLoadApps ?? true));
      this.toast.success(i18n.t('backup.imported'));
    } catch (err) {
      this.toast.error(err, i18n.t('backup.invalidFile'));
    }
  }
}

function isBackup(data: unknown): boolean {
  return typeof data === 'object' && data !== null && (data as { format?: unknown }).format === BACKUP_FORMAT;
}
