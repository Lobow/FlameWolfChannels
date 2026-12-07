import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DESKTOP_BRIDGE } from '../../core/bridge/desktop-bridge';
import { WorkspaceStore } from '../../core/state/workspace.store';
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
    AccountFormDialogComponent, AddWebAppDialogComponent,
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
        <app-welcome mode="no-account" (action)="creatingAccount.set(true)" />
      } @else if (store.activeAccount() && !store.activeApps().length) {
        <app-welcome mode="no-apps" (action)="addingApp.set(true)" />
      }
    </main>
    @if (creatingAccount()) { <app-account-form-dialog (closed)="creatingAccount.set(false)" /> }
    @if (addingApp() && store.activeAccount(); as account) {
      <app-add-webapp-dialog [account]="account" (closed)="addingApp.set(false)" />
    }
  `,
  styles: `
    :host { display: flex; height: 100vh; overflow: hidden; }
    main { position: relative; flex: 1; min-width: 0; background: var(--fw-bg); }
  `,
})
export class ShellComponent {
  protected readonly store = inject(WorkspaceStore);
  protected readonly creatingAccount = signal(false);
  protected readonly addingApp = signal(false);

  constructor() {
    const unsubscribe = inject(DESKTOP_BRIDGE).app.onSwitchApp((i) => this.store.selectAppByIndex(i));
    inject(DestroyRef).onDestroy(unsubscribe);
  }

  /** Ctrl/Cmd + 1..9 while the UI (not a web app) has focus. */
  protected onKey(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && /^[1-9]$/.test(event.key)) {
      event.preventDefault();
      this.store.selectAppByIndex(Number(event.key));
    }
  }
}
