/** Subset of Electron's <webview> element API used by the UI. */
export interface WebviewElement extends HTMLElement {
  src: string;
  partition: string;
  reload(): void;
  stop(): void;
  goBack(): void;
  goForward(): void;
  canGoBack(): boolean;
  canGoForward(): boolean;
  loadURL(url: string): Promise<void>;
  getURL(): string;
  setAudioMuted(muted: boolean): void;
  executeJavaScript(code: string): Promise<unknown>;
}

export interface PageTitleEvent extends Event {
  title: string;
}
export interface FaviconEvent extends Event {
  favicons: string[];
}
export interface FailLoadEvent extends Event {
  errorCode: number;
  errorDescription: string;
  isMainFrame: boolean;
}
