import { inject, Injectable, signal } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
  resolve: (ok: boolean) => void;
}

/** Promise-based confirmation dialog rendered by <app-confirm-host>. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly i18n = inject(I18nService);
  readonly pending = signal<ConfirmRequest | null>(null);

  ask(title: string, message: string, options: { confirmLabel?: string; danger?: boolean } = {}): Promise<boolean> {
    return new Promise((resolve) => {
      this.pending.set({
        title,
        message,
        confirmLabel: options.confirmLabel ?? this.i18n.t('common.confirm'),
        danger: options.danger ?? false,
        resolve: (ok) => {
          this.pending.set(null);
          resolve(ok);
        },
      });
    });
  }
}
