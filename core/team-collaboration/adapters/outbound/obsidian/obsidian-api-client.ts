/**
 * Obsidian Local REST API client
 * Plugin: https://github.com/coddingtonbear/obsidian-local-rest-api
 * Default endpoint: https://127.0.0.1:27123
 *
 * Uses node:https directly to bypass the self-signed certificate that
 * Obsidian generates for its local REST server.
 */

import { request as httpsRequest, Agent as HttpsAgent } from 'node:https';
import { request as httpRequest } from 'node:http';
import type { IncomingMessage } from 'node:http';

export interface ObsidianPingResult {
  status:        string;
  service:       string;
  authenticated: boolean;
  versions?: {
    obsidian?: string;
    self?:     string;
  };
  manifest?: {
    version?: string;
    [k: string]: unknown;
  };
}

export interface ObsidianFileEntry {
  path: string;
  type: 'file' | 'directory';
}

// Allow self-signed certs for localhost — Obsidian generates its own CA.
const localHttpsAgent = new HttpsAgent({ rejectUnauthorized: false });

// Encode each path segment individually, preserving `/` separators.
function encodePath(vaultRelPath: string): string {
  return vaultRelPath.split('/').map(encodeURIComponent).join('/');
}

interface FetchLike {
  ok:     boolean;
  status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}

function nodeRequest(
  url: string,
  method: string,
  headers: Record<string, string>,
  body?: string,
): Promise<FetchLike> {
  return new Promise((resolve, reject) => {
    const parsed   = new URL(url);
    const isHttps  = parsed.protocol === 'https:';
    const requester = isHttps ? httpsRequest : httpRequest;

    const options = {
      hostname: parsed.hostname,
      port:     parsed.port !== '' ? Number(parsed.port) : (isHttps ? 443 : 80),
      path:     parsed.pathname + parsed.search,
      method,
      headers,
      ...(isHttps ? { agent: localHttpsAgent } : {}),
    };

    const req = requester(options, (res: IncomingMessage) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        const rawBody = Buffer.concat(chunks).toString('utf-8');
        const status  = res.statusCode ?? 0;
        resolve({
          ok:     status >= 200 && status < 300,
          status,
          text:   () => Promise.resolve(rawBody),
          json:   () => {
            try { return Promise.resolve(JSON.parse(rawBody)); }
            catch { return Promise.reject(new Error('JSON parse failed')); }
          },
        });
      });
    });

    req.on('error', reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

export class ObsidianApiClient {
  private readonly baseUrl: string;
  private readonly headers: Record<string, string>;

  constructor(apiUrl: string, apiKey: string) {
    this.baseUrl = apiUrl.replace(/\/$/, '');
    const rawKey = apiKey.replace(/^Bearer\s+/i, '');
    this.headers = {
      'Authorization': `Bearer ${rawKey}`,
      'Accept':        'application/json',
    };
  }

  private get(path: string): Promise<FetchLike> {
    return nodeRequest(`${this.baseUrl}${path}`, 'GET', this.headers);
  }

  private put(path: string, content: string): Promise<FetchLike> {
    return nodeRequest(
      `${this.baseUrl}${path}`,
      'PUT',
      { ...this.headers, 'Content-Type': 'text/markdown' },
      content,
    );
  }

  async ping(): Promise<ObsidianPingResult> {
    const res = await this.get('/');
    if (!res.ok) throw new Error(`Obsidian API unreachable: ${res.status}`);
    return res.json() as Promise<ObsidianPingResult>;
  }

  async readFile(vaultRelPath: string): Promise<string> {
    const res = await nodeRequest(
      `${this.baseUrl}/vault/${encodePath(vaultRelPath)}`,
      'GET',
      { ...this.headers, 'Accept': 'text/markdown' },
    );
    if (!res.ok) throw new Error(`File not found: ${vaultRelPath} (${res.status})`);
    return res.text();
  }

  async writeFile(vaultRelPath: string, content: string): Promise<void> {
    const res = await this.put(`/vault/${encodePath(vaultRelPath)}`, content);
    if (!res.ok) throw new Error(`Write failed: ${vaultRelPath} (${res.status})`);
  }

  async listDirectory(folderPath: string): Promise<ObsidianFileEntry[]> {
    const normalized = folderPath.replace(/\/$/, '');
    const res = await this.get(`/vault/${encodePath(normalized)}/`);
    if (!res.ok) return [];
    try {
      // Obsidian Local REST API returns { files: string[] } where directory
      // entries end with "/" and file entries do not.
      const json = await res.json() as { files?: string[] };
      return (json.files ?? []).map(entry => {
        const isDir = entry.endsWith('/');
        return {
          path: isDir ? entry.slice(0, -1) : entry,
          type: (isDir ? 'directory' : 'file') as 'file' | 'directory',
        };
      });
    } catch {
      return [];
    }
  }

  async listSubdirectories(folderPath: string): Promise<string[]> {
    const entries = await this.listDirectory(folderPath);
    return entries
      .filter(e => e.type === 'directory')
      .map(e => e.path.split('/').filter(Boolean).pop() ?? e.path);
  }

  async fileExists(vaultRelPath: string): Promise<boolean> {
    try {
      const res = await nodeRequest(
        `${this.baseUrl}/vault/${encodePath(vaultRelPath)}`,
        'GET',
        { ...this.headers, 'Accept': 'text/markdown' },
      );
      return res.ok;
    } catch {
      return false;
    }
  }
}
