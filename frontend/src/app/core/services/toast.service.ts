import { inject, Injectable, signal } from '@angular/core';
import { ApiError } from '../api/api-client';
import { I18nService } from '../i18n/i18n.service';

export interface Toast {
  id: number;
  kind: 'info' | 'error' | 'success';
  message: string;
}

/** Lightweight, signal-based notification center for UI feedback. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly i18n = inject(I18nService);
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  show(message: string, kind: Toast['kind'] = 'info', durationMs = 4000): void {
    const toast = { id: ++this.seq, kind, message };
    this.toasts.update((list) => [...list, toast]);
    setTimeout(() => this.dismiss(toast.id), durationMs);
  }

  success(message: string): void {
    this.show(message, 'success');
  }

  /** Shows an API error in the UI language, else `fallback` (default: a generic message). */
  error(err: unknown, fallback?: string): void {
    const message = (err instanceof ApiError ? this.describe(err) : fallback) || this.i18n.t('error.generic');
    console.error(err);
    this.show(message, 'error', 6000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private describe(err: ApiError): string {
    if (err.code === 'validation_error') return this.i18n.t('error.invalidField', { field: err.field ?? '', message: err.message });
    if (err.code === 'conflict') return this.i18n.t('error.conflictEmail');
    if (err.code === 'not_found') return this.i18n.t('error.notFound');
    return err.message;
  }
}
