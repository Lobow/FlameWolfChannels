import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Theme } from '../models/settings.model';

const SAFE_KEY = /^[a-z][a-z-]{0,31}$/;
const SAFE_COLOR = /^#[0-9a-fA-F]{6}$/;

/** Applies a theme by writing CSS custom properties (--fw-*) on <html>. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);

  apply(theme: Theme): void {
    const root = this.doc.documentElement;
    for (const [key, value] of Object.entries(theme.colors)) {
      // Only well-formed tokens reach the style sheet.
      if (SAFE_KEY.test(key) && SAFE_COLOR.test(value)) {
        root.style.setProperty(`--fw-${key}`, value);
      }
    }
    root.style.colorScheme = theme.dark ? 'dark' : 'light';
    root.dataset['theme'] = theme.id;
  }
}
