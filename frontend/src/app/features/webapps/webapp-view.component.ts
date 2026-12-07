import {
  afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, signal, viewChild,
} from '@angular/core';
import { DESKTOP_BRIDGE } from '../../core/bridge/desktop-bridge';
import { WebApp } from '../../core/models/webapp.model';
import { SettingsStore } from '../../core/state/settings.store';
import { WorkspaceStore } from '../../core/state/workspace.store';
import { IconComponent } from '../../shared/ui/icon.component';
import { TranslatePipe } from '../../core/i18n/i18n.service';
import { parseUnreadFromTitle } from './unread-parser';
import { FailLoadEvent, FaviconEvent, PageTitleEvent, WebviewElement } from './webview.types';

/**
 * Wraps the page Notification API behind a switch the app flips at any time
 * (Do Not Disturb, account or app notifications off), so a change applies to
 * pages already open without reloading them. The main process also refuses
 * the permission for blocked sessions (service-worker notifications).
 */
const NOTIFICATION_GATE = `(() => {
  if (window.__fwcNotificationGate) return;
  const gate = { blocked: false };
  Object.defineProperty(window, '__fwcNotificationGate', { value: gate });
  const Original = window.Notification;
  if (!Original) return;
  const silent = () => ({ close() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } });
  function Gated(title, options) {
    return gate.blocked ? silent() : new Original(title, options);
  }
  Gated.prototype = Original.prototype;
  Object.defineProperty(Gated, 'permission', { get: () => (gate.blocked ? 'denied' : Original.permission) });
  Object.defineProperty(Gated, 'maxActions', { get: () => Original.maxActions });
  Gated.requestPermission = (callback) => {
    const result = gate.blocked ? Promise.resolve('denied') : Original.requestPermission();
    return result.then((value) => { if (typeof callback === 'function') callback(value); return value; });
  };
  window.Notification = Gated;
})();`;

const setNotificationsBlocked = (blocked: boolean) =>
  `window.__fwcNotificationGate && (window.__fwcNotificationGate.blocked = ${blocked ? 'true' : 'false'});`;

/**
 * Hosts one web app inside an Electron <webview>, running in the session
 * partition of its account (or its own isolated partition).
 * The element is created imperatively because the partition must be set
 * before the first navigation and can never change afterwards.
 */
@Component({
  selector: 'app-webapp-view',
  imports: [IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toolbar">
      <button class="icon-btn" type="button" [title]="'view.back' | t" [disabled]="!canGoBack()" (click)="webview?.goBack()"><app-icon name="back" /></button>
      <button class="icon-btn" type="button" [title]="'view.forward' | t" [disabled]="!canGoForward()" (click)="webview?.goForward()"><app-icon name="forward" /></button>
      <button class="icon-btn" type="button" [title]="'view.reload' | t" (click)="reload()"><app-icon name="refresh" /></button>
      <button class="icon-btn" type="button" [title]="'view.home' | t" (click)="home()"><app-icon name="home" /></button>
      <div class="address" [title]="currentUrl()">
        @if (app().isolated) { <app-icon name="lock" [size]="13" /> }
        <span>{{ pageTitle() || app().name }}</span>
      </div>
      <button class="icon-btn" type="button" [title]="'view.openExternal' | t" (click)="openExternal()"><app-icon name="external" /></button>
      @if (inSplit()) {
        <button class="icon-btn" type="button" [title]="'split.close' | t" [attr.aria-label]="'split.close' | t"
                (click)="store.removeFromSplit(app().id)"><app-icon name="x" /></button>
      }
    </div>
    @if (loading()) { <div class="progress"></div> }
    <div #host class="host"></div>
    @if (error(); as e) {
      <div class="error">
        <app-icon name="globe" [size]="48" />
        <h3>{{ 'view.loadFailed' | t: { name: app().name } }}</h3>
        <p>{{ e }}</p>
        <button class="btn" type="button" (click)="reload()">{{ 'view.retry' | t }}</button>
      </div>
    }
  `,
  host: { '(mousedown)': 'focusPane()' },
  styles: `
    :host { position: absolute; inset: 0; display: flex; flex-direction: column; }
    :host(.divided) { border-left: 2px solid var(--fw-border); }
    :host(.focused) .toolbar { box-shadow: inset 0 -2px 0 var(--fw-primary); }
    .toolbar { display: flex; align-items: center; gap: 4px; height: 44px; padding: 0 10px; border-bottom: 1px solid var(--fw-border);
      background: var(--fw-surface); }
    .address { flex: 1; display: flex; align-items: center; gap: 6px; margin: 0 8px; padding: 6px 12px; border-radius: 8px;
      background: var(--fw-surface-alt); color: var(--fw-text-muted); font-size: .85rem; overflow: hidden; white-space: nowrap; }
    .address span { overflow: hidden; text-overflow: ellipsis; }
    .progress { height: 2px; background: linear-gradient(90deg, var(--fw-gradient-from), var(--fw-gradient-to));
      animation: load 1.2s ease-in-out infinite; transform-origin: left; }
    /* The web app area belongs to the web app, never to the app theme:
       <webview> is transparent by default, so give it the neutral canvas a
       regular browser uses and stop our color-scheme from propagating. */
    .host { flex: 1; position: relative; background: #ffffff; color-scheme: normal; }
    .host ::ng-deep webview { position: absolute; inset: 0; display: flex; background: #ffffff; color-scheme: normal; }
    .error { position: absolute; inset: 44px 0 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 8px; background: var(--fw-bg); color: var(--fw-text-muted); text-align: center; }
    .error h3 { color: var(--fw-text); margin: 8px 0 0; }
    @keyframes load { 0% { transform: scaleX(0) } 60% { transform: scaleX(.8) } 100% { transform: scaleX(1); opacity: 0 } }
  `,
})
export class WebAppViewComponent {
  readonly app = input.required<WebApp>();
  /** Shown next to other apps (split screen): adds a close button. */
  readonly inSplit = input(false);

  protected readonly store = inject(WorkspaceStore);
  private readonly settings = inject(SettingsStore);
  private readonly bridge = inject(DESKTOP_BRIDGE);
  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');

  protected webview?: WebviewElement;
  private ready = false;
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly pageTitle = signal('');
  protected readonly currentUrl = signal('');
  protected readonly canGoBack = signal(false);
  protected readonly canGoForward = signal(false);

  constructor() {
    afterNextRender(() => this.createWebview());
    inject(DestroyRef).onDestroy(() => this.webview?.remove());

    // React to mute / notification changes (app, account or Do Not Disturb) without reloading.
    effect(() => {
      const muted = this.store.isMuted(this.app());
      if (this.ready) this.webview?.setAudioMuted(muted);
    });
    effect(() => {
      const blocked = this.notificationsBlocked();
      if (this.ready) void this.webview?.executeJavaScript(setNotificationsBlocked(blocked)).catch(() => undefined);
    });
  }

  private notificationsBlocked(): boolean {
    return (this.settings.settings()?.doNotDisturb ?? false) || !this.store.notificationsAllowed(this.app());
  }

  /** In a split screen, clicking a pane makes it the active app. */
  protected focusPane(): void {
    if (this.inSplit() && this.store.activeAppId() !== this.app().id) this.store.selectApp(this.app().id);
  }

  protected reload(): void {
    this.error.set(null);
    this.webview?.reload();
  }

  protected home(): void {
    this.error.set(null);
    void this.webview?.loadURL(this.app().url);
  }

  protected openExternal(): void {
    void this.bridge.app.openExternal(this.webview?.getURL() || this.app().url);
  }

  private createWebview(): void {
    const app = this.app();
    const wv = document.createElement('webview') as WebviewElement;
    // Order matters: partition before src. The main process validates both
    // (will-attach-webview) and strips any privileged preference.
    wv.setAttribute('partition', app.partition);
    wv.setAttribute('webpreferences', 'contextIsolation=yes, sandbox=yes');
    // Without allowpopups Electron drops window.open / target=_blank before the
    // main process' setWindowOpenHandler runs, so sign-in buttons do nothing.
    // The handler (security.ts) still decides: auth hosts open in-app, the rest
    // go to the system browser.
    wv.setAttribute('allowpopups', '');
    wv.setAttribute('src', app.url);

    wv.addEventListener('dom-ready', () => this.onDomReady());
    // Clicks inside the page never reach our DOM, but the <webview> element takes focus.
    wv.addEventListener('focus', () => this.focusPane());
    wv.addEventListener('did-start-loading', () => this.loading.set(true));
    wv.addEventListener('did-stop-loading', () => {
      this.loading.set(false);
      this.syncNavigation();
    });
    wv.addEventListener('did-navigate-in-page', () => this.syncNavigation());
    wv.addEventListener('page-title-updated', (e) => {
      const title = (e as PageTitleEvent).title;
      this.pageTitle.set(title);
      this.store.setUnread(app.id, parseUnreadFromTitle(title));
    });
    wv.addEventListener('page-favicon-updated', (e) => {
      const icon = (e as FaviconEvent).favicons?.[0];
      if (icon) this.store.setFavicon(app.id, icon);
    });
    wv.addEventListener('did-fail-load', (e) => {
      const ev = e as FailLoadEvent;
      // -3 = ERR_ABORTED (redirects / cancelled navigations): not an error for the user.
      if (ev.isMainFrame && ev.errorCode !== -3) this.error.set(`${ev.errorDescription} (${ev.errorCode})`);
    });

    this.host().nativeElement.appendChild(wv);
    this.webview = wv;
  }

  private onDomReady(): void {
    const wv = this.webview!;
    this.ready = true;
    wv.setAudioMuted(this.store.isMuted(this.app()));
    // Installed on every page load (dom-ready fires again after each navigation).
    void wv.executeJavaScript(NOTIFICATION_GATE + setNotificationsBlocked(this.notificationsBlocked())).catch(() => undefined);
    this.syncNavigation();
  }

  private syncNavigation(): void {
    const wv = this.webview;
    if (!wv || !this.ready) return;
    this.currentUrl.set(wv.getURL());
    this.canGoBack.set(wv.canGoBack());
    this.canGoForward.set(wv.canGoForward());
  }
}
