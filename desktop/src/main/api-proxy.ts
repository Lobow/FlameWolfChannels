import { ApiRequest, ApiResponse, HttpMethod } from '../shared/ipc-contract';
import { BackendProcess } from './backend-process';

const METHODS: ReadonlySet<HttpMethod> = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const PATH_PATTERN = /^\/api(\/[a-z0-9-]+)+$/;
const MAX_BODY_BYTES = 64 * 1024;
/** Account pictures travel as base64 PNG data URLs (see backend maxAvatarBodyBytes). */
const MAX_AVATAR_BODY_BYTES = 1024 * 1024;
const AVATAR_PATH = /^\/api\/accounts\/[a-f0-9-]{8,64}\/avatar$/;
/** An imported backup carries every account picture (see backend maxImportBodyBytes). */
const MAX_IMPORT_BODY_BYTES = 32 * 1024 * 1024;
const BACKUP_PATH = '/api/backup';
const TIMEOUT_MS = 10_000;

/**
 * Forwards validated renderer requests to the Go backend, attaching the
 * secret token. The renderer never learns the backend port or token.
 */
export class ApiProxy {
  constructor(private readonly backend: BackendProcess) {}

  async forward(input: unknown): Promise<ApiResponse> {
    const req = this.validate(input);
    const body = req.body === undefined ? undefined : JSON.stringify(req.body);
    const limit = this.bodyLimit(req);
    if (body && Buffer.byteLength(body) > limit) {
      throw new Error('Request body too large');
    }

    const res = await fetch(`${this.backend.baseUrl}${req.path}`, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${this.backend.token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, data: text ? (JSON.parse(text) as unknown) : null };
  }

  private bodyLimit(req: ApiRequest): number {
    if (req.method === 'PUT' && AVATAR_PATH.test(req.path)) return MAX_AVATAR_BODY_BYTES;
    if (req.method === 'POST' && req.path === BACKUP_PATH) return MAX_IMPORT_BODY_BYTES;
    return MAX_BODY_BYTES;
  }

  private validate(input: unknown): ApiRequest {
    if (typeof input !== 'object' || input === null) throw new Error('Invalid request');
    const { method, path, body } = input as Record<string, unknown>;
    if (typeof method !== 'string' || !METHODS.has(method as HttpMethod)) throw new Error('Invalid method');
    if (typeof path !== 'string' || path.length > 256 || !PATH_PATTERN.test(path)) throw new Error('Invalid path');
    return { method: method as HttpMethod, path, body };
  }
}
