import path from 'node:path';
import { app, BrowserWindow, Menu, nativeImage, Tray } from 'electron';
import { ASSETS_DIR } from './main-window';
import { strings } from './i18n';

/** System tray icon plus OS unread badge (dock, taskbar overlay, launcher). */
export class TrayController {
  private tray?: Tray;
  private unread = 0;
  private readonly badgeImage = nativeImage.createFromPath(path.join(ASSETS_DIR, 'badge.png'));

  constructor(
    private readonly getWindow: () => BrowserWindow | undefined,
    private readonly onQuit: () => void,
  ) {}

  create(): void {
    const icon = nativeImage.createFromPath(path.join(ASSETS_DIR, process.platform === 'darwin' ? 'tray-16.png' : 'tray-32.png'));
    this.tray = new Tray(icon);
    this.tray.on('click', () => this.showWindow());
    this.refreshTexts();
  }

  /** Re-applies every label in the current shell language. */
  refreshTexts(): void {
    if (!this.tray) return;
    const s = strings();
    this.tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: s.trayShow, click: () => this.showWindow() },
        { type: 'separator' },
        { label: s.trayQuit, click: () => this.onQuit() },
      ]),
    );
    this.setUnread(this.unread);
  }

  setUnread(count: number): void {
    const total = Number.isInteger(count) && count > 0 ? Math.min(count, 9999) : 0;
    this.unread = total;
    const s = strings();
    this.tray?.setToolTip(total ? `Flame Wolf Channels — ${s.unreadTooltip(total)}` : 'Flame Wolf Channels');
    if (process.platform === 'win32') {
      this.getWindow()?.setOverlayIcon(total ? this.badgeImage : null, total ? s.unreadOverlay(total) : '');
    } else {
      app.setBadgeCount(total);
    }
  }

  showWindow(): void {
    const win = this.getWindow();
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }

  destroy(): void {
    this.tray?.destroy();
  }
}
