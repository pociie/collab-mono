export class CollabHttpError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly body?: string,
  ) {
    super(message);
    this.name = 'CollabHttpError';
  }
}

export interface HttpClient {
  get<T>(path: string, params?: Record<string, string | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  patch<T>(path: string, body?: unknown): Promise<T>;
}

function withParams(url: URL, params?: Record<string, string | undefined>) {
  if (!params) return;
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, value);
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new CollabHttpError(
      body || `Collab service responded with ${response.status}.`,
      response.status,
      body,
    );
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export function createHttpClient(baseUrl: string): HttpClient {
  const base = baseUrl.replace(/\/$/, '');

  return {
    async get<T>(path: string, params?: Record<string, string | undefined>) {
      const url = new URL(`${base}${path}`);
      withParams(url, params);
      return parseResponse<T>(await fetch(url, { cache: 'no-store' }));
    },

    async post<T>(path: string, body?: unknown) {
      return parseResponse<T>(await fetch(`${base}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      }));
    },

    async patch<T>(path: string, body?: unknown) {
      return parseResponse<T>(await fetch(`${base}${path}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      }));
    },
  };
}
