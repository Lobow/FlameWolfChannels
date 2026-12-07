import { inject, Injectable } from '@angular/core';
import { DESKTOP_BRIDGE } from '../bridge/desktop-bridge';

/** Error returned by the backend, normalized for the UI. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

interface ErrorEnvelope {
  error?: { code?: string; message?: string; field?: string };
}

/** Thin typed client over the desktop bridge (requests go main → Go backend). */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly bridge = inject(DESKTOP_BRIDGE);

  get<T>(path: string): Promise<T> {
    return this.send<T>('GET', path);
  }
  post<T>(path: string, body: unknown): Promise<T> {
    return this.send<T>('POST', path, body);
  }
  put<T>(path: string, body: unknown): Promise<T> {
    return this.send<T>('PUT', path, body);
  }
  patch<T>(path: string, body: unknown): Promise<T> {
    return this.send<T>('PATCH', path, body);
  }
  delete<T>(path: string): Promise<T> {
    return this.send<T>('DELETE', path);
  }

  private async send<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.bridge.api.request(method, path, body);
    if (!res.ok) {
      const err = (res.data as ErrorEnvelope | null)?.error;
      throw new ApiError(res.status, err?.code ?? 'unknown', err?.message ?? '', err?.field);
    }
    return res.data as T;
  }
}
