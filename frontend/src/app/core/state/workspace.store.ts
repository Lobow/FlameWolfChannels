import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { DESKTOP_BRIDGE } from '../bridge/desktop-bridge';
import { Account, AccountInput, AccountPatch } from '../models/account.model';
import { CatalogApp, WebApp, WebAppInput, WebAppPatch } from '../models/webapp.model';
import { AccountRepository, CatalogRepository, WebAppRepository } from '../repositories/repositories';
import { ToastService } from '../services/toast.service';
import { I18nService } from '../i18n/i18n.service';

export type MainView = 'apps' | 'settings';

/** Most web apps shown side by side in a split screen. */
export const MAX_SPLIT_PANES = 4;

/**
 * Single source of truth for accounts, web apps and navigation.
 * Components read signals and call intent methods; persistence goes through
 * the repositories.
 */
@Injectable({ providedIn: 'root' })
export class WorkspaceStore {
  private readonly accountsRepo = inject(AccountRepository);
  private readonly webAppsRepo = inject(WebAppRepository);
  private readonly catalogRepo = inject(CatalogRepository);
  private readonly bridge = inject(DESKTOP_BRIDGE);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  // ---- state ----
  readonly accounts = signal<Account[]>([]);
  readonly webApps = signal<WebApp[]>([]);
  readonly catalog = signal<CatalogApp[]>([]);
  readonly activeAccountId = signal<string | null>(null);
  readonly activeAppId = signal<string | null>(null);
  readonly view = signal<MainView>('apps');
  /** Apps whose <webview> was already created (kept alive afterwards). */
  readonly mountedAppIds = signal<ReadonlySet<string>>(new Set());
  readonly unread = signal<Readonly<Record<string, number>>>({});
  readonly favicons = signal<Readonly<Record<string, string>>>({});
  /** Web app being dragged from the sidebar (drives the split-screen drop zone). */
  readonly draggingAppId = signal<string | null>(null);
  /** Split-screen panes per account (app ids, left to right). Kept for the session only. */
  private readonly splitByAccount = signal<Readonly<Record<string, readonly string[]>>>({});
  /** Last app opened per account, restored when switching accounts. */
  private readonly lastAppByAccount = new Map<string, string>();

  // ---- derived ----
  private readonly accountById = computed(() => new Map(this.accounts().map((a) => [a.id, a])));
  readonly activeAccount = computed(() => this.accounts().find((a) => a.id === this.activeAccountId()) ?? null);
  readonly activeApps = computed(() =>
    this.webApps()
      .filter((w) => w.accountId === this.activeAccountId())
      .sort((a, b) => a.position - b.position),
  );
  readonly activeApp = computed(() => this.webApps().find((w) => w.id === this.activeAppId()) ?? null);
  /** Apps with a live <webview>: opened once, enabled, and in an enabled account. */
  readonly mountedApps = computed(() => {
    const accounts = this.accountById();
    return this.webApps().filter((w) => w.enabled && accounts.get(w.accountId)?.enabled !== false && this.mountedAppIds().has(w.id));
  });
  /**
   * Apps on screen, left to right: the split-screen panes of the active
   * account, or just the active app.
   */
  readonly panes = computed<readonly string[]>(() => {
    const account = this.activeAccount();
    if (!account?.enabled) return [];
    const usable = new Set(this.activeApps().filter((a) => a.enabled).map((a) => a.id));
    const split = (this.splitByAccount()[account.id] ?? []).filter((id) => usable.has(id));
    if (split.length > 1) return split;
    const active = this.activeAppId();
    return active && usable.has(active) ? [active] : [];
  });
  readonly unreadByAccount = computed(() => {
    const totals: Record<string, number> = {};
    const unread = this.unread();
    for (const app of this.webApps()) {
      if (!this.notificationsAllowed(app)) continue;
      totals[app.accountId] = (totals[app.accountId] ?? 0) + (unread[app.id] ?? 0);
    }
    return totals;
  });
  readonly totalUnread = computed(() => Object.values(this.unreadByAccount()).reduce((a, b) => a + b, 0));

  constructor() {
    effect(() => void this.bridge.app.setBadge(this.totalUnread()));
    // The main process refuses notifications for these sessions (including
    // service-worker ones) the moment a switch changes.
    effect(() => {
      const blocked = new Set<string>();
      for (const account of this.accounts()) {
        if (!account.enabled || !account.notificationsEnabled) blocked.add(account.partition);
      }
      for (const app of this.webApps()) {
        if (app.isolated && !this.notificationsAllowed(app)) blocked.add(app.partition);
      }
      void this.bridge.sessions.blockNotifications([...blocked]);
    });
  }

  // ---- effective switches (app switch combined with its account's) ----
  isMuted(app: WebApp): boolean {
    return app.muted || this.accountById().get(app.accountId)?.muted === true;
  }

  /** Whether the app may notify and count unread (Do Not Disturb is applied separately). */
  notificationsAllowed(app: WebApp): boolean {
    const account = this.accountById().get(app.accountId);
    return app.notificationsEnabled && account?.notificationsEnabled !== false && account?.enabled !== false;
  }

  // ---- loading ----
  async load(eagerMount: boolean): Promise<void> {
    const [accounts, webApps, catalog] = await Promise.all([
      this.accountsRepo.list(),
      this.webAppsRepo.listAll(),
      this.catalogRepo.apps(),
    ]);
    this.accounts.set(accounts);
    this.webApps.set(webApps);
    this.catalog.set(catalog);
    if (eagerMount) {
      this.mountedAppIds.set(new Set(webApps.filter((w) => w.enabled).map((w) => w.id)));
    }
    if (accounts.length) this.selectAccount(accounts[0].id);
  }

  // ---- navigation ----
  selectAccount(id: string): void {
    this.activeAccountId.set(id);
    this.view.set('apps');
    const apps = this.activeApps();
    const remembered = this.lastAppByAccount.get(id);
    const next = apps.find((a) => a.id === remembered) ?? apps.find((a) => a.enabled);
    if (next) this.selectApp(next.id);
    else this.activeAppId.set(null);
  }

  selectApp(id: string): void {
    const app = this.webApps().find((w) => w.id === id);
    if (!app || !app.enabled) return;
    // In a split screen, picking an app that is not on screen swaps it into the focused pane.
    const panes = this.panes();
    if (panes.length > 1 && !panes.includes(id) && app.accountId === this.activeAccountId()) {
      const next = [...panes];
      next[Math.max(0, panes.indexOf(this.activeAppId() ?? ''))] = id;
      this.setSplit(app.accountId, next);
    }
    this.view.set('apps');
    this.activeAppId.set(id);
    this.lastAppByAccount.set(app.accountId, id);
    this.mountedAppIds.update((set) => (set.has(id) ? set : new Set(set).add(id)));
  }

  selectAppByIndex(index: number): void {
    const app = this.activeApps().filter((a) => a.enabled)[index - 1];
    if (app) this.selectApp(app.id);
  }

  // ---- split screen ----
  /** Adds an app of the active account next to the ones on screen. */
  addToSplit(id: string): void {
    const app = this.webApps().find((w) => w.id === id);
    if (!app || !app.enabled || app.accountId !== this.activeAccountId()) return;
    const panes = this.panes();
    if (!panes.includes(id)) {
      if (panes.length >= MAX_SPLIT_PANES) {
        this.toast.show(this.i18n.t('split.full', { max: MAX_SPLIT_PANES }));
        return;
      }
      this.setSplit(app.accountId, [...panes, id]);
    }
    this.selectApp(id);
  }

  /** Closes one pane of the split screen; the last pane left fills the screen. */
  removeFromSplit(id: string): void {
    const accountId = this.activeAccountId();
    const panes = this.panes();
    if (!accountId || panes.length < 2 || !panes.includes(id)) return;
    const next = panes.filter((p) => p !== id);
    this.setSplit(accountId, next);
    if (this.activeAppId() === id) this.selectApp(next[0]);
  }

  private setSplit(accountId: string, ids: readonly string[]): void {
    this.splitByAccount.update((all) => ({ ...all, [accountId]: ids.length > 1 ? ids : [] }));
  }

  openSettings(): void {
    this.view.set(this.view() === 'settings' ? 'apps' : 'settings');
  }

  // ---- runtime signals coming from web views ----
  setUnread(appId: string, count: number): void {
    if ((this.unread()[appId] ?? 0) === count) return;
    this.unread.update((u) => ({ ...u, [appId]: count }));
  }

  setFavicon(appId: string, url: string): void {
    if (!/^https:\/\//.test(url)) return;
    this.favicons.update((f) => ({ ...f, [appId]: url }));
  }

  // ---- accounts ----
  async createAccount(input: AccountInput): Promise<Account | null> {
    try {
      const account = await this.accountsRepo.create(input);
      this.accounts.update((list) => [...list, account]);
      this.selectAccount(account.id);
      this.toast.success(this.i18n.t('account.created', { name: account.name }));
      return account;
    } catch (err) {
      this.toast.error(err);
      return null;
    }
  }

  async updateAccount(id: string, input: AccountInput): Promise<boolean> {
    try {
      const updated = await this.accountsRepo.update(id, input);
      this.accounts.update((list) => list.map((a) => (a.id === id ? updated : a)));
      return true;
    } catch (err) {
      this.toast.error(err);
      return false;
    }
  }

  /**
   * Sets (PNG data URL) or clears (null) the account picture. Returns false
   * and shows the error when it fails; the account itself is kept.
   */
  async setAccountAvatar(id: string, pngDataUrl: string | null): Promise<boolean> {
    try {
      const updated = pngDataUrl
        ? await this.accountsRepo.setAvatar(id, pngDataUrl)
        : await this.accountsRepo.removeAvatar(id);
      this.accounts.update((list) => list.map((a) => (a.id === id ? updated : a)));
      return true;
    } catch (err) {
      this.toast.error(err);
      return false;
    }
  }

  /** Changes the account switches (sound, notifications, enabled). */
  async patchAccount(id: string, patch: AccountPatch): Promise<boolean> {
    try {
      const updated = await this.accountsRepo.patch(id, patch);
      this.accounts.update((list) => list.map((a) => (a.id === id ? updated : a)));
      return true;
    } catch (err) {
      this.toast.error(err);
      return false;
    }
  }

  /** Forgets everything (before an import reloads the configuration). Live web views are destroyed. */
  reset(): void {
    this.view.set('apps');
    this.activeAccountId.set(null);
    this.activeAppId.set(null);
    this.mountedAppIds.set(new Set());
    this.unread.set({});
    this.favicons.set({});
    this.splitByAccount.set({});
    this.draggingAppId.set(null);
    this.lastAppByAccount.clear();
    this.webApps.set([]);
    this.accounts.set([]);
  }

  async removeAccount(id: string): Promise<void> {
    try {
      const result = await this.accountsRepo.remove(id);
      const remainingApps = this.webApps().filter((w) => w.accountId !== id);
      this.unmount(this.webApps().filter((w) => w.accountId === id).map((w) => w.id));
      this.webApps.set(remainingApps);
      this.accounts.update((list) => list.filter((a) => a.id !== id));
      // Webviews are gone now; wipe cookies/tokens of that identity from disk.
      await this.bridge.sessions.purge(result.purgedPartitions);
      const first = this.accounts()[0];
      if (first) this.selectAccount(first.id);
      else {
        this.activeAccountId.set(null);
        this.activeAppId.set(null);
      }
      this.toast.success(this.i18n.t('account.removed'));
    } catch (err) {
      this.toast.error(err);
    }
  }

  async reorderAccounts(ids: string[]): Promise<void> {
    const previous = this.accounts();
    const byId = new Map(previous.map((a) => [a.id, a]));
    this.accounts.set(ids.map((id, position) => ({ ...byId.get(id)!, position })));
    try {
      await this.accountsRepo.reorder(ids);
    } catch (err) {
      this.accounts.set(previous);
      this.toast.error(err);
    }
  }

  // ---- web apps ----
  async addWebApp(accountId: string, input: WebAppInput): Promise<boolean> {
    try {
      const app = await this.webAppsRepo.create(accountId, input);
      this.webApps.update((list) => [...list, app]);
      this.selectApp(app.id);
      return true;
    } catch (err) {
      this.toast.error(err);
      return false;
    }
  }

  async updateWebApp(id: string, patch: WebAppPatch): Promise<boolean> {
    try {
      const updated = await this.webAppsRepo.update(id, patch);
      this.webApps.update((list) => list.map((w) => (w.id === id ? updated : w)));
      if (!updated.enabled) {
        this.unmount([id]);
        if (this.activeAppId() === id) this.selectAccount(updated.accountId);
      }
      return true;
    } catch (err) {
      this.toast.error(err);
      return false;
    }
  }

  async removeWebApp(id: string): Promise<void> {
    const app = this.webApps().find((w) => w.id === id);
    if (!app) return;
    try {
      const result = await this.webAppsRepo.remove(id);
      this.unmount([id]);
      this.webApps.update((list) => list.filter((w) => w.id !== id));
      await this.bridge.sessions.purge(result.purgedPartitions);
      if (this.activeAppId() === id) this.selectAccount(app.accountId);
    } catch (err) {
      this.toast.error(err);
    }
  }

  async reorderWebApps(accountId: string, ids: string[]): Promise<void> {
    const previous = this.webApps();
    const pos = new Map(ids.map((id, i) => [id, i]));
    this.webApps.set(previous.map((w) => (pos.has(w.id) ? { ...w, position: pos.get(w.id)! } : w)));
    try {
      await this.webAppsRepo.reorder(accountId, ids);
    } catch (err) {
      this.webApps.set(previous);
      this.toast.error(err);
    }
  }

  private unmount(ids: string[]): void {
    const drop = new Set(ids);
    this.mountedAppIds.update((set) => new Set([...set].filter((id) => !drop.has(id))));
    this.unread.update((u) => Object.fromEntries(Object.entries(u).filter(([k]) => !drop.has(k))));
  }
}
