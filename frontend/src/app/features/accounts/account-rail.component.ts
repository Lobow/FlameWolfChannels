import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Account } from '../../core/models/account.model';
import { ACCOUNT_SWITCHES, AccountSwitch, isSwitchOn, switchPatch } from './account-switches';
import { SettingsStore } from '../../core/state/settings.store';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { IconComponent } from '../../shared/ui/icon.component';
import { AccountFormDialogComponent } from './account-form-dialog.component';
import { I18nService, TranslatePipe } from '../../core/i18n/i18n.service';
import { DESKTOP_BRIDGE } from '../../core/bridge/desktop-bridge';

import { ISSUES_URL, SUPPORT_URL } from '../../core/links';

interface AccountMenu {
  accountId: string;
  x: number;
  y: number;
}

/** Leftmost column: logo, accounts (identities) and global actions. */
@Component({
  selector: 'app-account-rail',
  imports: [IconComponent, AccountFormDialogComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'menu.set(null)', '(document:keydown.escape)': 'menu.set(null)', '(window:blur)': 'menu.set(null)' },
  template: `
    <img class="logo" src="logo.png" alt="Flame Wolf Channels" />
    <nav class="accounts" [attr.aria-label]="'rail.accounts' | t">
      @for (account of store.accounts(); track account.id) {
        <button type="button" class="account" draggable="true"
                [class.active]="account.id === store.activeAccountId() && store.view() === 'apps'" [class.off]="!account.enabled"
                [style.--ring]="account.color" [title]="tooltip(account)"
                (click)="store.selectAccount(account.id)" (dblclick)="edit(account)" (contextmenu)="openMenu($event, account)"
                (dragstart)="dragId = account.id" (dragover)="$event.preventDefault()" (drop)="drop(account.id)">
          <span class="avatar" [style.background]="account.color">
            @if (account.avatar) { <img [src]="account.avatar" alt="" /> } @else { {{ initials(account) }} }
          </span>
          @if (store.unreadByAccount()[account.id]; as n) {
            <span class="badge">{{ n > 99 ? '99+' : n }}</span>
          }
          @if (account.muted && account.enabled) {
            <span class="flag" aria-hidden="true"><app-icon name="mute" [size]="10" /></span>
          }
        </button>
      }
      <button type="button" class="add" [title]="'rail.addAccount' | t" (click)="creating.set(true)">
        <app-icon name="plus" [size]="20" />
      </button>
    </nav>
    <div class="actions">
      <button type="button" class="icon-btn" [title]="'rail.sponsor' | t" [attr.aria-label]="'rail.sponsor' | t" (click)="openSponsor()">
        <app-icon name="coffee" />
      </button>
      <button type="button" class="icon-btn" [class.on]="settings.settings()?.doNotDisturb"
              [title]="(settings.settings()?.doNotDisturb ? 'rail.dndOn' : 'rail.dnd') | t"
              [attr.aria-pressed]="settings.settings()?.doNotDisturb ?? false"
              (click)="settings.update({ doNotDisturb: !settings.settings()?.doNotDisturb })">
        <app-icon [name]="settings.settings()?.doNotDisturb ? 'bellOff' : 'bell'" />
      </button>
      <button type="button" class="icon-btn" [class.on]="store.view() === 'settings'" [title]="'rail.settings' | t" (click)="store.openSettings()">
        <app-icon name="settings" />
      </button>
      <button type="button" class="icon-btn" [title]="'rail.reportIssue' | t" [attr.aria-label]="'rail.reportIssue' | t" (click)="reportIssue()">
        <app-icon name="bug" />
      </button>
    </div>

    @if (menuAccount(); as account) {
      <div class="popover" role="menu" [attr.aria-label]="'account.options' | t" [style.left.px]="menu()!.x" [style.top.px]="menu()!.y"
           (click)="$event.stopPropagation()">
        <header><span class="dot" [style.background]="account.color"></span>{{ account.name }}</header>
        @for (s of switches; track s.key) {
          <label class="switch">
            <span><strong>{{ s.label | t }}</strong><small>{{ s.help | t }}</small></span>
            <input type="checkbox" role="switch" [checked]="isOn(account, s.key)" (change)="toggle(account, s.key)" />
          </label>
        }
        <hr />
        <button type="button" class="item" (click)="menu.set(null); edit(account)"><app-icon name="edit" [size]="15" /> {{ 'account.editDetails' | t }}</button>
      </div>
    }
    @if (creating()) {
      <app-account-form-dialog (closed)="creating.set(false)" />
    }
    @if (editing(); as account) {
      <app-account-form-dialog [account]="account" (closed)="editing.set(null)" />
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 72px; padding: 14px 0;
      background: var(--fw-rail); border-right: 1px solid color-mix(in srgb, var(--fw-border) 60%, transparent); }
    .logo { width: 44px; height: 44px; border-radius: 12px; filter: drop-shadow(0 4px 10px rgb(255 90 0 / .35)); }
    .accounts { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 10px; overflow-y: auto; padding: 6px 0; width: 100%; }
    .account { position: relative; border: 0; background: none; padding: 3px; border-radius: 50%; cursor: pointer;
      box-shadow: 0 0 0 2px transparent; transition: box-shadow .15s, transform .15s; }
    .account:hover { transform: scale(1.06); }
    .account.active { box-shadow: 0 0 0 2px var(--ring); }
    .account.active::before { content: ''; position: absolute; left: -14px; top: 10px; bottom: 10px; width: 4px;
      border-radius: 0 4px 4px 0; background: linear-gradient(var(--fw-gradient-from), var(--fw-gradient-to)); }
    .avatar { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; color: #fff; font-weight: 700;
      font-size: .95rem; text-shadow: 0 1px 2px rgb(0 0 0 / .35); overflow: hidden; }
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    .badge { position: absolute; top: -2px; right: -4px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px;
      background: var(--fw-badge); color: #fff; font-size: .68rem; font-weight: 700; display: grid; place-items: center;
      border: 2px solid var(--fw-rail); }
    .add { width: 42px; height: 42px; border-radius: 50%; border: 2px dashed var(--fw-border); background: none;
      color: var(--fw-text-muted); cursor: pointer; display: grid; place-items: center; }
    .add:hover { color: var(--fw-primary); border-color: var(--fw-primary); }
    .account.off .avatar { opacity: .4; filter: grayscale(.6); }
    .flag { position: absolute; bottom: 0; right: -2px; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center;
      background: var(--fw-surface); color: var(--fw-text-muted); border: 2px solid var(--fw-rail); }
    .actions { display: flex; flex-direction: column; gap: 6px; }
    .popover { position: fixed; z-index: 60; width: 290px; padding: 8px; border-radius: 14px; background: var(--fw-surface);
      border: 1px solid var(--fw-border); box-shadow: 0 16px 40px rgb(0 0 0 / .45); }
    .popover header { display: flex; align-items: center; gap: 8px; padding: 6px 8px 10px; font-weight: 700; overflow: hidden;
      white-space: nowrap; text-overflow: ellipsis; }
    .popover .dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
    .popover .switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px; border-radius: 10px; cursor: pointer; }
    .popover .switch:hover { background: var(--fw-surface-alt); }
    .popover .switch small { display: block; color: var(--fw-text-muted); font-size: .78rem; margin-top: 2px; line-height: 1.35; }
    .popover hr { border: 0; height: 1px; background: var(--fw-border); margin: 6px 0; }
    .popover .item { width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px; border: 0; border-radius: 10px;
      background: none; color: var(--fw-text); cursor: pointer; font: inherit; font-size: .9rem; text-align: left; }
    .popover .item:hover { background: var(--fw-surface-alt); }
    .icon-btn.on { color: var(--fw-primary); background: var(--fw-surface-alt); }
  `,
})
export class AccountRailComponent {
  protected readonly store = inject(WorkspaceStore);
  protected readonly settings = inject(SettingsStore);
  private readonly bridge = inject(DESKTOP_BRIDGE);
  private readonly i18n = inject(I18nService);
  protected readonly creating = signal(false);
  protected readonly menu = signal<AccountMenu | null>(null);
  /** Read live from the store so the switches reflect every change at once. */
  protected readonly menuAccount = computed(() => {
    const id = this.menu()?.accountId;
    return id ? (this.store.accounts().find((a) => a.id === id) ?? null) : null;
  });
  protected readonly switches = ACCOUNT_SWITCHES;
  protected readonly editing = signal<Account | null>(null);
  protected dragId: string | null = null;

  protected initials(account: Account): string {
    const parts = account.name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
  }

  protected openSponsor(): void {
    void this.bridge.app.openExternal(SUPPORT_URL);
  }

  protected reportIssue(): void {
    void this.bridge.app.openExternal(ISSUES_URL);
  }

  protected edit(account: Account): void {
    this.menu.set(null);
    this.editing.set(account);
  }

  protected tooltip(account: Account): string {
    const label = account.name + (account.email ? ' — ' + account.email : '');
    return account.enabled ? label : this.i18n.t('rail.accountDisabled', { name: label });
  }

  protected openMenu(event: MouseEvent, account: Account): void {
    event.preventDefault();
    event.stopPropagation();
    const width = 290;
    const height = 290;
    this.menu.set({
      accountId: account.id,
      x: Math.min(event.clientX + 4, window.innerWidth - width - 8),
      y: Math.max(8, Math.min(event.clientY, window.innerHeight - height - 8)),
    });
  }

  protected isOn(account: Account, key: AccountSwitch): boolean {
    return isSwitchOn(account, key);
  }

  protected toggle(account: Account, key: AccountSwitch): void {
    void this.store.patchAccount(account.id, switchPatch(key, !isSwitchOn(account, key)));
  }

  protected drop(targetId: string): void {
    const from = this.dragId;
    this.dragId = null;
    if (!from || from === targetId) return;
    const ids = this.store.accounts().map((a) => a.id).filter((id) => id !== from);
    ids.splice(ids.indexOf(targetId), 0, from);
    void this.store.reorderAccounts(ids);
  }
}
