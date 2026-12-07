<p align="center">
  <img src="logo.png" alt="Flame Wolf Channels" width="160" />
</p>

<h1 align="center">Flame Wolf Channels</h1>

<p align="center">
  <b>English</b> · <a href="README.pt-BR.md">Português (Brasil)</a>
</p>

<p align="center">
  <a href="https://github.com/sponsors/Lobow"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="48" /></a>
</p>

A desktop workspace for web apps: put Gmail, WhatsApp, Slack, Teams, Notion and any website in a single
window, with **several Google accounts signed in at the same time**, each one in its own isolated
browser session.

| Layer | Technology |
| --- | --- |
| Desktop shell | Electron 45 (TypeScript) → `.exe` (Windows), `.app`/`.dmg` (macOS), `.AppImage` (Linux) |
| Interface | Angular 22 (standalone, signals, zoneless) |
| Backend | Go ≥ 1.24, standard library only |
| Storage | Local JSON file + account pictures, in the user data folder |

## Features

- **Accounts (identities)** with name, e-mail, color and an optional **photo**. Each account has its own
  persistent browser partition (cookies, storage and cache), so you can sign in to a different Google
  account in each one.
- **Web apps per account**: a catalog of 24 apps (Google Workspace, WhatsApp, Telegram, Slack, Discord,
  Teams, Outlook, Notion, GitHub, Claude…) with brand icons, or any `https` URL.
  - *Account session*: the app shares the account sign-in (sign in to Google once, use Gmail, Drive and Calendar).
  - *Isolated session* 🔒: the app has its own sign-in, e.g. a second WhatsApp in the same account.
- **Unread counters** per app and per account, badge on the dock/taskbar and in the system tray.
- **12 themes** (default: *Graphite*). Themes style only the app interface; web apps always keep their
  own colors. *Web apps appearance* (Light, System or Dark) controls the `prefers-color-scheme` websites see.
- **Languages**: English and Portuguese (Brazil), or *Automatic* to follow the operating system.
- Do not disturb, per-app mute and notifications, compact sidebar, on-demand loading, drag and drop
  reordering, `Ctrl/Cmd + 1…9` shortcuts, tray icon, single instance.
- Deleting an account (or an isolated app) **erases** all of its session data from disk.

## Using the app

1. **Create an account** with the **+** button on the left rail. Give it a name (e.g. *Personal*,
   *Work*), an optional e-mail, a color and, if you want, a photo.
2. **Add web apps** with *Add app* in the sidebar. Pick one from the *Catalog* or enter any `https`
   URL in *Custom*, and choose between *Account session* and *Isolated session*.
3. **Sign in** inside the web app as you would in a browser. The session is saved for that account.
4. **Switch** between accounts on the left rail and between apps in the sidebar (or `Ctrl/Cmd + 1…9`).
5. **Right-click** an app to edit, mute, turn notifications on/off, disable or remove it.
   Double-click (or right-click) an account to edit it, change its photo or delete it.
6. Open **Settings** (gear icon) to choose the language, theme, web apps appearance and general options.

### Where your data is stored

Everything stays on your computer, in the user data folder (readable only by your user):

| OS | Folder |
| --- | --- |
| Linux | `~/.config/Flame Wolf Channels/` |
| Windows | `%APPDATA%\Flame Wolf Channels\` |
| macOS | `~/Library/Application Support/Flame Wolf Channels/` |

- `data/database.json` – accounts, web apps and settings.
- `data/avatars/<account-id>.png` – account photos.
- `Partitions/` – browser sessions (cookies, sign-ins) of each account and isolated app.

To start from scratch, close the app and delete this folder (this signs you out of everything).

## Development

### Requirements

- Node.js ≥ 22
- Go ≥ 1.24
- Python 3 with Pillow, only to regenerate the icons (`npm run icons`)

### Commands

```bash
git clone https://github.com/Lobow/FlameWolfChannels.git
cd FlameWolfChannels

npm run setup          # installs frontend and desktop dependencies
npm run dev            # backend + ng serve + Electron with Angular live reload
npm start              # full build and opens the app (production mode)
npm test               # go vet + go test + Angular tests (vitest)
npm run icons          # regenerates every icon from logo.png

npm run dist:linux     # release/*.AppImage  (x64 + arm64)
npm run dist:win       # release/*.exe       (NSIS installer + portable)
npm run dist:mac       # release/*.app/.dmg  (x64 + arm64)
```

In `npm run dev`, open the developer tools with `Ctrl+Shift+I` (or *View → Toggle Developer Tools*;
press `Alt` to show the menu bar). They are disabled in packaged builds.

> **Packaging per OS**: the AppImage is built on Linux. The `.exe` is best built on Windows (or on
> Linux with Wine). The `.app`/`.dmg` requires macOS, and distributing it requires signing and
> notarization.

### Project structure

```text
backend/    Go API (Clean Architecture): domain → usecase → interfaces/httpapi, infrastructure adapters
frontend/   Angular UI: core (i18n, models, repositories, state), features, shared/ui
desktop/    Electron main process, preload, security policies, tray, backend process manager
scripts/    dev runner, Go cross-compilation, icon generator
```

The UI never talks to the backend directly: requests go through the Electron main process over a
validated IPC channel, which forwards them to the Go backend on `127.0.0.1` with a per-run secret token.

### Security highlights

- Renderer with `sandbox`, `contextIsolation`, no `nodeIntegration` and a strict CSP, served from the
  privileged `app://renderer` protocol.
- Web views never get a preload or Node, only accept the app's own partitions and `http(s)` URLs; sign-in
  pages stay in the app and other links open in the default browser.
- Backend listens on loopback only, with a random 256-bit token, anti DNS-rebinding `Host` checks,
  strict JSON decoding and request size limits.
- Data folder `0700`, files `0600`, atomic writes. Account photos are decoded and re-encoded before
  being saved.

### Extending

- **Catalog app**: `backend/internal/infrastructure/catalog/apps.go` (plus its brand icon in
  `frontend/src/app/shared/ui/brand-icons.ts` and its texts in `frontend/src/app/core/i18n/translations.ts`).
- **Theme**: `backend/internal/infrastructure/catalog/themes.go`.
- **Language**: add a dictionary to `frontend/src/app/core/i18n/translations.ts` (the compiler lists
  missing keys), allow it in `backend/internal/domain/settings.go` and add the shell strings in
  `desktop/src/main/i18n.ts`.

## Support

If Flame Wolf Channels is useful to you, you can support its development:

<a href="https://github.com/sponsors/Lobow"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="48" /></a>

## Credits

- Brand icons: [UIcons by Flaticon](https://www.flaticon.com/uicons).
