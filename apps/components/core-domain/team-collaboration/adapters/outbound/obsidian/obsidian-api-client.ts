/**
 * Obsidian Local REST API client
 * Plugin: https://github.com/coddingtonbear/obsidian-local-rest-api
 * Default endpoint: https://127.0.0.1:27123
 *
 * Uses node:https directly to bypass the self-signed certificate that
 * Obsidian generates for its local REST server.
 */

import { request as httpRequest } from 'node:http';
import type { IncomingMessage } from 'node:http';
import { Agent as HttpsAgent, request as httpsRequest } from 'node:https';

export interface ObsidianPingResult {
  status: string;
  service: string;
  authenticated: boolean;
  versions?: {
    obsidian?: string;
    self?: string;
  };
  manifest?: {
    version?: string;
    [key: string]: unknown;
  };
}

export interface ObsidianFileEntry {
  path: string;
  type: 'file' | 'directory';
}

export interface ObsidianApiResponse {
  readonly ok: boolean;
  readonly status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}

export interface ObsidianApiRequest {
  readonly method?: 'GET' | 'PUT' | 'PATCH' | 'DELETE';
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
  readonly query?: Readonly<Record<string, string>>;
}

// Allow self-signed certs for localhost — Obsidian generates its own CA.
const localHttpsAgent = new HttpsAgent({ rejectUnauthorized: false });

// Encode each path segment individually, preserving `/` separators.
function encodePath(vaultRelPath: string): string {
  return vaultRelPath.split('/').map(encodeURIComponent).join('/');
}

function nodeRequest(
  url: string,
  method: string,
  headers: Readonly<Record<string, string>>,
  body?: string,
): Promise<ObsidianApiResponse> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const isHttps = parsed.protocol === 'https:';
    const requester = isHttps ? httpsRequest : httpRequest;

    const request = requester(
      {
        hostname: parsed.hostname,
        port: parsed.port !== '' ? Number(parsed.port) : isHttps ? 443 : 80,
        path: parsed.pathname + parsed.search,
        method,
        headers,
        ...(isHttps ? { agent: localHttpsAgent } : {}),
      },
      (response: IncomingMessage) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => {
          const rawBody = Buffer.concat(chunks).toString('utf-8');
          const status = response.statusCode ?? 0;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            text: () => Promise.resolve(rawBody),
            json: () => {
              try {
                return Promise.resolve(JSON.parse(rawBody) as unknown);
              } catch {
                return Promise.reject(new Error('Invalid JSON response'));
              }
            },
          });
        });
      },
    );

    request.on('error', reject);
    if (body !== undefined) request.write(body);
    request.end();
  });
}

export class ObsidianApiClient {
  private readonly baseUrl: string;
  private readonly authorization: string;

  constructor(apiUrl: string, apiKey: string) {
    this.baseUrl = apiUrl.replace(/\/$/, '');
    this.authorization = `Bearer ${apiKey.replace(/^Bearer\s+/i, '')}`;
  }

  request(path: string, options: ObsidianApiRequest = {}): Promise<ObsidianApiResponse> {
    const query = new URLSearchParams(options.query);
    const suffix = query.size > 0 ? `?${query.toString()}` : '';
    return nodeRequest(
      `${this.baseUrl}${path}${suffix}`,
      options.method ?? 'GET',
      {
        Accept: 'application/json',
        ...options.headers,
        Authorization: this.authorization,
      },
      options.body,
    );
  }

  requestVaultFile(
    vaultRelPath: string,
    options: ObsidianApiRequest = {},
  ): Promise<ObsidianApiResponse> {
    return this.request(`/vault/${encodePath(vaultRelPath)}`, options);
  }

  async ping(): Promise<ObsidianPingResult> {
    const response = await this.request('/');
    if (!response.ok) throw new Error(`Obsidian API unavailable (${response.status})`);
    return response.json() as Promise<ObsidianPingResult>;
  }

  async readFile(vaultRelPath: string): Promise<string> {
    const response = await this.requestVaultFile(vaultRelPath, {
      headers: { Accept: 'text/markdown' },
    });
    if (!response.ok) throw new Error(`Obsidian file read failed (${response.status})`);
    return response.text();
  }

  async writeFile(vaultRelPath: string, content: string): Promise<void> {
    const response = await this.requestVaultFile(vaultRelPath, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/markdown' },
      body: content,
    });
    if (!response.ok) throw new Error(`Obsidian file write failed (${response.status})`);
  }

  async listDirectory(folderPath: string): Promise<ObsidianFileEntry[]> {
    const normalized = folderPath.replace(/\/$/, '');
    const response = await this.request(`/vault/${encodePath(normalized)}/`);
    if (!response.ok) return [];
    try {
      // Obsidian Local REST API returns { files: string[] } where directory
      // entries end with "/" and file entries do not.
      const json = (await response.json()) as { files?: string[] };
      return (json.files ?? []).map(entry => {
        const isDirectory = entry.endsWith('/');
        return {
          path: isDirectory ? entry.slice(0, -1) : entry,
          type: isDirectory ? 'directory' : 'file',
        };
      });
    } catch {
      return [];
    }
  }

  async listSubdirectories(folderPath: string): Promise<string[]> {
    const entries = await this.listDirectory(folderPath);
    return entries
      .filter(entry => entry.type === 'directory')
      .map(entry => entry.path.split('/').filter(Boolean).pop() ?? entry.path);
  }

  async fileExists(vaultRelPath: string): Promise<boolean> {
    try {
      const response = await this.requestVaultFile(vaultRelPath, {
        headers: { Accept: 'text/markdown' },
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}
