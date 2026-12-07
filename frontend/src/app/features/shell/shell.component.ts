import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { DESKTOP_BRIDGE } from '../../core/bridge/desktop-bridge';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { BackupService } from '../../core/services/backup.service';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { IconComponent } from '../../shared/ui/icon.component';
import { UpdateDialogComponent } from '../../shared/ui/update-dialog.component';
import { UpdateService } from '../../core/services/update.service';
import { AccountFormDialogComponent } from '../accounts/account-form-dialog.component';
import { AccountRailComponent } from '../accounts/account-rail.component';
import { SettingsPageComponent } from '../settings/settings-page.component';
import { AddWebAppDialogComponent } from '../webapps/add-webapp-dialog.component';
import { AppSidebarComponent } from '../webapps/app-sidebar.component';
import { WebviewStackComponent } from '../webapps/webview-stack.component';
import { WelcomeComponent } from '../welcome/welcome.component';

/** Main layout: accounts rail | apps sidebar | content. */
@Component({
  selector: 'app-shell',
  imports: [
    AccountRailComponent, AppSidebarComponent, WebviewStackComponent, SettingsPageComponent, WelcomeComponent,
    AccountFormDialogComponent, AddWebAppDialogComponent, IconComponent, TranslatePipe, UpdateDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    <app-account-rail />
    @if (store.activeAccount()) { <app-sidebar /> }
    <main>
      <app-webview-stack />
      @if (store.view() === 'settings') {
        <app-settings-page />
      } @else if (!store.accounts().length) {
        <app-welcome mode="no-account" (action)="creatingAccount.set(true)" (importFile)="backup.importFile($event)" />
      } @else if (store.activeAccount(); as account) {
        @if (!account.enabled) {
          <app-welcome mode="account-disabled" [accountName]="account.name" (action)="store.patchAccount(account.id, { enabled: true })" />
        } @else if (!store.activeApps().length) {
          <app-welcome mode="no-apps" (action)="addingApp.set(true)" />
        }
      }
      @if (dropZone()) {
        <div class="dropzone" [class.over]="dragOver()" (dragenter)="dragOver.set(true)" (dragleave)="dragOver.set(false)"
             (dragover)="allowDrop($event)" (drop)="dropApp($event)">
          <div class="slots">
            @for (id of store.panes(); track id) { <span></span> }
            <span class="new"><app-icon name="columns" [size]="28" /></span>
          </div>
          <strong>{{ 'split.drop' | t }}</strong>
          <small>{{ 'split.dropHint' | t }}</small>
        </div>
      }
    </main>
    @if (creatingAccount()) { <app-account-form-dialog (closed)="creatingAccount.set(false)" /> }
    @if (addingApp() && store.activeAccount(); as account) {
      <app-add-webapp-dialog [account]="account" (closed)="addingApp.set(false)" />
    }
    <app-update-dialog />
  `,
  styles: `
    :host { display: flex; height: 100vh; overflow: hidden; }
    main { position: relative; flex: 1; min-width: 0; background: var(--fw-bg); }
    /* Covers the web views: a <webview> swallows drag events, so the drop target must sit above it. */
    .dropzone { position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 8px; padding: 24px; text-align: center; color: var(--fw-text);
      background: color-mix(in srgb, var(--fw-bg) 78%, transparent); backdrop-filter: blur(3px);
      border: 3px dashed color-mix(in srgb, var(--fw-primary) 55%, transparent); border-radius: 14px; margin: 8px; }
    .dropzone.over { border-color: var(--fw-primary); background: color-mix(in srgb, var(--fw-primary) 14%, var(--fw-bg)); }
    .dropzone small { color: var(--fw-text-muted); }
    .slots { display: flex; gap: 8px; width: min(420px, 80%); height: 120px; margin-bottom: 10px; pointer-events: none; }
    .slots span { flex: 1; border-radius: 10px; background: var(--fw-surface-alt); border: 1px solid var(--fw-border); }
    .slots .new { display: grid; place-items: center; color: var(--fw-primary);
      background: color-mix(in srgb, var(--fw-primary) 16%, transparent); border: 2px solid var(--fw-primary); }
    .dropzone > strong, .dropzone > small { pointer-events: none; }
  `,
})
export class ShellComponent {
  protected readonly store = inject(WorkspaceStore);
  protected readonly backup = inject(BackupService);
  protected readonly creatingAccount = signal(false);
  protected readonly addingApp = signal(false);
  protected readonly dragOver = signal(false);
  /** Shown while a web app that is not on screen yet is dragged from the sidebar. */
  protected readonly dropZone = computed(() => {
    const id = this.store.draggingAppId();
    return !!id && this.store.view() === 'apps' && this.store.activeAccount()?.enabled === true && !this.store.panes().includes(id);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    const unsubscribe = inject(DESKTOP_BRIDGE).app.onSwitchApp((i) => this.store.selectAppByIndex(i));
    destroyRef.onDestroy(unsubscribe);
    inject(UpdateService).start(destroyRef);
  }

  protected allowDrop(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }

  protected dropApp(event: DragEvent): void {
    event.preventDefault();
    const id = this.store.draggingAppId();
    this.dragOver.set(false);
    this.store.draggingAppId.set(null);
    if (id) this.store.addToSplit(id);
  }

  /** Ctrl/Cmd + 1..9 while the UI (not a web app) has focus. */
  protected onKey(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && /^[1-9]$/.test(event.key)) {
      event.preventDefault();
      this.store.selectAppByIndex(Number(event.key));
    }
  }
}
