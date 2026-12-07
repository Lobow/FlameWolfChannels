import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';
import { WebApp } from '../../core/models/webapp.model';
import { ConfirmService } from '../../core/services/confirm.service';
import { SettingsStore } from '../../core/state/settings.store';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { AppTileComponent } from '../../shared/ui/app-tile.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { AddWebAppDialogComponent } from './add-webapp-dialog.component';
import { EditWebAppDialogComponent } from './edit-webapp-dialog.component';

interface ContextMenu {
  app: WebApp;
  x: number;
  y: number;
}

/** Column with the web apps of the active account. */
@Component({
  selector: 'app-sidebar',
  imports: [AppTileComponent, IconComponent, AddWebAppDialogComponent, EditWebAppDialogComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.compact]': 'compact()', '(document:click)': 'menu.set(null)' },
  template: `
    @if (store.activeAccount(); as account) {
      <header>
        @if (!compact()) {
          <span class="dot" [style.background]="account.color"></span>
          <span class="title" [title]="account.email || account.name">{{ account.name }}</span>
        }
        <button type="button" class="icon-btn collapse" (click)="toggleCompact()"
                [title]="(compact() ? 'sidebar.expand' : 'sidebar.collapse') | t" [attr.aria-label]="(compact() ? 'sidebar.expand' : 'sidebar.collapse') | t"
                [attr.aria-expanded]="!compact()">
          <app-icon [name]="compact() ? 'panelOpen' : 'panelClose'" [size]="18" />
        </button>
      </header>
      <nav aria-label="Web apps">
        @for (app of store.activeApps(); track app.id; let i = $index) {
          <button type="button" class="app" draggable="true"
                  [class.active]="app.id === store.activeAppId() && store.view() === 'apps'" [class.disabled]="!app.enabled"
                  [title]="app.name + (i < 9 ? ' (Ctrl+' + (i + 1) + ')' : '')"
                  (click)="store.selectApp(app.id)" (contextmenu)="openMenu($event, app)"
                  (dragstart)="dragStart($event, app)" (dragend)="dragEnd()" (dragover)="$event.preventDefault()" (drop)="drop(app)">
            <app-tile [name]="app.name" [color]="app.color" [catalogId]="app.catalogId" [icon]="store.favicons()[app.id]" [size]="compact() ? 34 : 30" />
            @if (!compact()) { <span class="name">{{ app.name }}</span> }
            <span class="flags">
              @if (app.isolated) { <app-icon name="lock" [size]="12" [title]="'sidebar.isolated' | t" /> }
              @if (app.muted) { <app-icon name="mute" [size]="12" /> }
            </span>
            @if (app.notificationsEnabled && store.unread()[app.id]; as n) {
              <span class="badge">{{ n > 99 ? '99+' : n }}</span>
            }
          </button>
        }
        <button type="button" class="app add" (click)="adding.set(true)" [title]="'sidebar.addApp' | t">
          <span class="plus"><app-icon name="plus" /></span>
          @if (!compact()) { <span class="name">{{ 'sidebar.addAppShort' | t }}</span> }
        </button>
      </nav>

      @if (menu(); as m) {
        <ul class="menu" role="menu" [style.left.px]="m.x" [style.top.px]="m.y" (click)="$event.stopPropagation()">
          <li><button type="button" (click)="act(m.app, 'edit')"><app-icon name="edit" [size]="15" /> {{ 'sidebar.edit' | t }}</button></li>
          <li><button type="button" (click)="act(m.app, 'mute')"><app-icon [name]="m.app.muted ? 'volume' : 'mute'" [size]="15" /> {{ (m.app.muted ? 'sidebar.unmute' : 'sidebar.mute') | t }}</button></li>
          <li><button type="button" (click)="act(m.app, 'notify')"><app-icon [name]="m.app.notificationsEnabled ? 'bellOff' : 'bell'" [size]="15" /> {{ (m.app.notificationsEnabled ? 'sidebar.notifyOff' : 'sidebar.notifyOn') | t }}</button></li>
          <li><button type="button" (click)="act(m.app, 'toggle')"><app-icon name="power" [size]="15" /> {{ (m.app.enabled ? 'sidebar.disable' : 'sidebar.enable') | t }}</button></li>
          <li class="sep"></li>
          <li><button type="button" class="danger" (click)="act(m.app, 'remove')"><app-icon name="trash" [size]="15" /> {{ 'common.remove' | t }}</button></li>
        </ul>
      }
      @if (adding()) { <app-add-webapp-dialog [account]="account" (closed)="adding.set(false)" /> }
      @if (editing(); as app) { <app-edit-webapp-dialog [app]="app" (closed)="editing.set(null)" /> }
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; width: 220px; background: var(--fw-sidebar); border-right: 1px solid var(--fw-border);
      transition: width .2s; }
    :host.compact { width: 64px; }
    header { display: flex; align-items: center; gap: 10px; height: 52px; padding: 0 16px; border-bottom: 1px solid var(--fw-border); font-weight: 700; }
    :host.compact header { justify-content: center; padding: 0; }
    .dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
    .title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .collapse { margin-left: auto; color: var(--fw-text-muted); flex: none; }
    :host.compact .collapse { margin: 0; }
    nav { flex: 1; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 2px; }
    .app { position: relative; display: flex; align-items: center; gap: 10px; padding: 7px 8px; border-radius: 10px; border: 0;
      background: none; color: var(--fw-text); cursor: pointer; text-align: left; font: inherit; }
    :host.compact .app { justify-content: center; padding: 7px 0; }
    .app:hover { background: var(--fw-surface-alt); }
    .app.active { background: color-mix(in srgb, var(--fw-primary) 18%, transparent); }
    .app.active::before { content: ''; position: absolute; left: -8px; top: 8px; bottom: 8px; width: 3px; border-radius: 0 3px 3px 0; background: var(--fw-primary); }
    .app.disabled { opacity: .45; }
    .name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .92rem; }
    .flags { display: flex; gap: 2px; color: var(--fw-text-muted); }
    :host.compact .flags { display: none; }
    .badge { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px; background: var(--fw-badge); color: #fff;
      font-size: .7rem; font-weight: 700; display: grid; place-items: center; }
    :host.compact .badge { position: absolute; top: 2px; right: 4px; min-width: 16px; height: 16px; font-size: .62rem; }
    .add { color: var(--fw-text-muted); }
    .plus { width: 30px; height: 30px; border-radius: 30%; border: 2px dashed var(--fw-border); display: grid; place-items: center; }
    .add:hover { color: var(--fw-primary); }
    .menu { position: fixed; z-index: 50; list-style: none; margin: 0; padding: 6px; min-width: 210px; border-radius: 12px;
      background: var(--fw-surface); border: 1px solid var(--fw-border); box-shadow: 0 12px 32px rgb(0 0 0 / .4); }
    .menu button { width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 0; border-radius: 8px;
      background: none; color: var(--fw-text); cursor: pointer; font: inherit; font-size: .9rem; text-align: left; }
    .menu button:hover { background: var(--fw-surface-alt); }
    .menu .danger { color: var(--fw-danger); }
    .sep { height: 1px; background: var(--fw-border); margin: 4px 0; }
  `,
})
export class AppSidebarComponent {
  protected readonly store = inject(WorkspaceStore);
  private readonly settings = inject(SettingsStore);
  private readonly confirm = inject(ConfirmService);
  private readonly i18n = inject(I18nService);
  protected readonly adding = signal(false);
  protected readonly editing = signal<WebApp | null>(null);
  protected readonly menu = signal<ContextMenu | null>(null);
  protected readonly compact = () => this.settings.settings()?.compactSidebar ?? false;
  protected dragId: string | null = null;

  protected openMenu(event: MouseEvent, app: WebApp): void {
    event.preventDefault();
    event.stopPropagation();
    this.menu.set({ app, x: event.clientX, y: Math.min(event.clientY, window.innerHeight - 240) });
  }

  protected async act(app: WebApp, action: 'edit' | 'mute' | 'notify' | 'toggle' | 'remove'): Promise<void> {
    this.menu.set(null);
    switch (action) {
      case 'edit':
        this.editing.set(app);
        break;
      case 'mute':
        await this.store.updateWebApp(app.id, { muted: !app.muted });
        break;
      case 'notify':
        await this.store.updateWebApp(app.id, { notificationsEnabled: !app.notificationsEnabled });
        break;
      case 'toggle':
        await this.store.updateWebApp(app.id, { enabled: !app.enabled });
        break;
      case 'remove': {
        const { i18n } = this;
        const message = i18n.t('sidebar.removeMessage', { name: app.name }) + (app.isolated ? ' ' + i18n.t('sidebar.removeIsolatedDetail') : '');
        if (await this.confirm.ask(i18n.t('sidebar.removeTitle'), message, { confirmLabel: i18n.t('common.remove'), danger: true })) {
          await this.store.removeWebApp(app.id);
        }
      }
    }
  }

  protected toggleCompact(): void {
    void this.settings.update({ compactSidebar: !this.compact() });
  }

  protected dragStart(event: DragEvent, app: WebApp): void {
    this.dragId = app.id;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', app.name);
    }
    // Next tick: changing the page during dragstart can make Chromium cancel the drag.
    if (app.enabled) setTimeout(() => this.store.draggingAppId.set(app.id));
  }

  protected dragEnd(): void {
    this.dragId = null;
    this.store.draggingAppId.set(null);
  }

  protected drop(target: WebApp): void {
    const from = this.dragId;
    this.dragId = null;
    this.store.draggingAppId.set(null);
    if (!from || from === target.id) return;
    const ids = this.store.activeApps().map((a) => a.id).filter((id) => id !== from);
    ids.splice(ids.indexOf(target.id), 0, from);
    void this.store.reorderWebApps(target.accountId, ids);
  }
}
