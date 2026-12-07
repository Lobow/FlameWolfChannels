import { app, BrowserWindow, session, shell, WebContents } from 'electron';
import { IpcChannel } from '../shared/ipc-contract';
import { SessionManager } from './session-manager';
import { installWebAuthnTimeout } from './webauthn';

/** Hosts whose pop-ups must stay in-app (OAuth / SSO flows need window.opener). */
const AUTH_POPUP_HOSTS = [
  'accounts.google.com',
  'login.microsoftonline.com',
  'login.live.com',
  'appleid.apple.com',
  'github.com',
  'slack.com',
  'www.facebook.com',
];

export function isWebUrl(raw: string): boolean {
  try {
    const { protocol } = new URL(raw);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

function isAuthPopup(raw: string): boolean {
  try {
    const host = new URL(raw).hostname;
    return AUTH_POPUP_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Opens a link in the user's default browser, only for http(s). */
export function openExternalSafely(url: string): void {
  if (isWebUrl(url)) void shell.openExternal(url);
}

interface SecurityDeps {
  sessions: SessionManager;
  isAppUrl: (url: string) => boolean;
  getMainWindow: () => BrowserWindow | undefined;
}

/**
 * Applies Electron security recommendations to every WebContents:
 * https://www.electronjs.org/docs/latest/tutorial/security
 */
export function applySecurityPolicies({ sessions, isAppUrl, getMainWindow }: SecurityDeps): void {
  // The UI itself never needs any permission.
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);

  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() === 'webview') {
      hardenGuest(contents, getMainWindow);
      return;
    }

    // Main window (and in-app auth pop-ups).
    contents.on('will-attach-webview', (event, webPreferences, params) => {
      // Guests never get Node, a preload script, or relaxed web security.
      delete webPreferences.preload;
      webPreferences.nodeIntegration = false;
      webPreferences.nodeIntegrationInSubFrames = false;
      webPreferences.contextIsolation = true;
      webPreferences.sandbox = true;
      webPreferences.webSecurity = true;
      webPreferences.allowRunningInsecureContent = false;

      if (!SessionManager.isValidPartition(params.partition) || !isWebUrl(params.src)) {
        event.preventDefault();
        return;
      }
      sessions.configure(params.partition);
    });

    contents.on('will-navigate', (event, url) => {
      if (!isAppUrl(url) && contents === getMainWindow()?.webContents) {
        event.preventDefault();
        openExternalSafely(url);
      }
    });

    contents.setWindowOpenHandler(({ url }) => {
      openExternalSafely(url);
      return { action: 'deny' };
    });
  });
}

/** Rules for the web apps (guest pages inside <webview>). */
function hardenGuest(contents: WebContents, getMainWindow: () => BrowserWindow | undefined): void {
  installWebAuthnTimeout(contents);
  // In-app auth pop-ups (see below) host the same sign-in pages.
  contents.on('did-create-window', (popup) => installWebAuthnTimeout(popup.webContents));

  contents.setWindowOpenHandler(({ url, disposition }) => {
    if (isAuthPopup(url) && disposition !== 'new-window') {
      // A plain link / target=_blank to a login page (e.g. Gmail's "Sign in"):
      // nothing waits on window.opener, so sign in inside the web app itself
      // and the user lands back in it, logged in.
      void contents.loadURL(url);
      return { action: 'deny' };
    }
    if (isAuthPopup(url)) {
      // A real OAuth/SSO pop-up (window.open with features): the opener needs
      // window.opener, so keep it as an in-app pop-up window.
      // Same session as the opener, so the login lands in the right account.
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 720,
          autoHideMenuBar: true,
          webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
        },
      };
    }
    openExternalSafely(url);
    return { action: 'deny' };
  });

  contents.on('will-navigate', (event, url) => {
    if (!isWebUrl(url)) event.preventDefault();
  });

  // Ctrl/Cmd + 1..9 switches apps even while a web app has focus.
  contents.on('before-input-event', (_event, input) => {
    if (input.type !== 'keyDown' || !(input.control || input.meta) || !/^[1-9]$/.test(input.key)) return;
    getMainWindow()?.webContents.send(IpcChannel.ShortcutSwitchApp, Number(input.key));
  });
}
