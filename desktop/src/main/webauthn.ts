import { webFrameMain, WebContents } from 'electron';

/**
 * Electron has no WebAuthn dialog (Chrome's passkey / security-key / phone UI)
 * and, on Linux and macOS, no platform authenticator. There a
 * `navigator.credentials.get/create` call for a passkey never settles, not
 * even after its own `timeout`, so sign-in pages such as Microsoft's
 * "Face, fingerprint, PIN or security key" wait forever with nothing on screen.
 *
 * This shim enforces the timeout (at most 15 s): it aborts the stuck request
 * and rejects with NotAllowedError, the error a browser gives when the user
 * cancels. Sites then offer their other sign-in methods. Conditional
 * (autofill) requests are left alone because they are meant to stay pending.
 *
 * Windows is untouched: Chromium hands WebAuthn to the native Windows Hello
 * dialog there.
 */
const WEBAUTHN_TIMEOUT_SHIM = `(() => {
  const creds = navigator.credentials;
  if (!creds || creds.__fwcWebAuthnShim) return;
  Object.defineProperty(creds, '__fwcWebAuthnShim', { value: true });
  const LIMIT_MS = 15000;
  for (const method of ['get', 'create']) {
    const original = creds[method].bind(creds);
    creds[method] = function (options) {
      if (!options || !options.publicKey || options.mediation === 'conditional') return original(options);
      const controller = new AbortController();
      const outer = options.signal;
      if (outer) {
        if (outer.aborted) controller.abort(outer.reason);
        else outer.addEventListener('abort', () => controller.abort(outer.reason), { once: true });
      }
      const ms = Math.min(options.publicKey.timeout || LIMIT_MS, LIMIT_MS);
      let timer;
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new DOMException('The operation either timed out or was not allowed.', 'NotAllowedError'));
        }, ms);
      });
      return Promise.race([original({ ...options, signal: controller.signal }), timeout])
        .finally(() => clearTimeout(timer));
    };
  }
})();`;

const NEEDS_SHIM = process.platform !== 'win32';

/** Installs the shim in every frame a guest page (or its auth pop-up) loads. */
export function installWebAuthnTimeout(contents: WebContents): void {
  if (!NEEDS_SHIM) return;
  const inject = (frame: Electron.WebFrameMain | null | undefined): void => {
    if (!frame || frame.isDestroyed()) return;
    if (!frame.url.startsWith('https:')) return; // WebAuthn only exists in secure contexts
    void frame.executeJavaScript(WEBAUTHN_TIMEOUT_SHIM).catch(() => undefined);
  };
  contents.on('dom-ready', () => inject(contents.mainFrame));
  contents.on('did-frame-finish-load', (_event, _isMainFrame, processId, routingId) => {
    inject(webFrameMain.fromId(processId, routingId));
  });
}
