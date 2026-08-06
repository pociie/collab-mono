import { randomUUID } from 'node:crypto';
import type { ObsidianApiClient, ObsidianApiResponse } from './obsidian-api-client.js';

export const SUPPORTED_OBSIDIAN_PLUGIN_VERSION = '5.0.2' as const;
export const SUPPORTED_MARKDOWN_PATCH_VERSION = '2' as const;

const DOCUMENT_MAP_MEDIA_TYPE = 'application/vnd.olrapi.document-map+json';
const SENTINEL_DIRECTORY = 'collab/.transport-sentinels';
const SENTINEL_PATTERN =
  /^collab\/\.transport-sentinels\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.md$/;

export type ObsidianVaultTransportErrorKind =
  | 'not_found'
  | 'unauthorized'
  | 'conflict'
  | 'read_only'
  | 'unavailable'
  | 'invalid_response'
  | 'unsupported_version';

export class ObsidianVaultTransportError extends Error {
  constructor(
    readonly kind: ObsidianVaultTransportErrorKind,
    readonly status?: number,
  ) {
    super(errorMessage(kind));
    this.name = 'ObsidianVaultTransportError';
  }

  toJSON(): {
    readonly name: string;
    readonly kind: ObsidianVaultTransportErrorKind;
    readonly status?: number;
  } {
    return {
      name: this.name,
      kind: this.kind,
      status: this.status,
    };
  }
}

export interface ObsidianVaultCapabilities {
  readonly pluginVersion: typeof SUPPORTED_OBSIDIAN_PLUGIN_VERSION;
  readonly markdownPatchVersion: typeof SUPPORTED_MARKDOWN_PATCH_VERSION;
}

export interface ObsidianVaultDocument {
  readonly content: string;
  readonly revision: string;
}

export type ObsidianSentinelOutcome =
  | {
      readonly kind: 'verified';
      readonly sentinelPath: string;
    }
  | {
      readonly kind: 'cleanup_required';
      readonly sentinelPath: string;
    };

export class ObsidianVaultTransport {
  private compatibility?: Promise<ObsidianVaultCapabilities>;

  constructor(private readonly client: ObsidianApiClient) {}

  negotiate(): Promise<ObsidianVaultCapabilities> {
    this.compatibility ??= this.negotiateCompatibility();
    return this.compatibility;
  }

  async readDocument(vaultRelPath: string): Promise<ObsidianVaultDocument> {
    await this.negotiate();
    const documentMap = await this.safeVaultRequest(vaultRelPath, {
      headers: {
        Accept: DOCUMENT_MAP_MEDIA_TYPE,
        'Markdown-Patch-Version': SUPPORTED_MARKDOWN_PATCH_VERSION,
      },
    });
    requireStatus(documentMap, 200);

    const revision = await readDocumentMapRevision(documentMap);
    const contentResponse = await this.safeVaultRequest(vaultRelPath, {
      headers: { Accept: 'text/markdown' },
    });
    requireStatus(contentResponse, 200);

    return {
      content: await contentResponse.text(),
      revision,
    };
  }

  async replaceDocumentRoot(
    vaultRelPath: string,
    content: string,
    expectedRevision: string,
  ): Promise<void> {
    await this.negotiate();
    if (expectedRevision.length === 0) {
      throw new ObsidianVaultTransportError('invalid_response');
    }

    const response = await this.safeVaultRequest(vaultRelPath, {
      method: 'PATCH',
      headers: {
        'Markdown-Patch-Version': SUPPORTED_MARKDOWN_PATCH_VERSION,
        'Target-Type': 'heading',
        Target: 'null',
        Operation: 'replace',
        'If-Match': expectedRevision,
        'Content-Type': 'text/markdown',
      },
      body: content,
    });
    requireStatus(response, 200);
  }

  async verifySentinelWrite(): Promise<ObsidianSentinelOutcome> {
    await this.negotiate();
    const sentinelId = randomUUID();
    const sentinelPath = `${SENTINEL_DIRECTORY}/${sentinelId}.md`;
    const sentinelContent = `collab-transport-sentinel:${sentinelId}`;
    let operationFailure: unknown;
    let cleanupProven = false;

    try {
      const writeResponse = await this.safeVaultRequest(sentinelPath, {
        method: 'PUT',
        headers: { 'Content-Type': 'text/markdown' },
        body: sentinelContent,
      });
      requireStatus(writeResponse, 200, 204);

      const readResponse = await this.safeVaultRequest(sentinelPath, {
        headers: { Accept: 'text/markdown' },
      });
      requireStatus(readResponse, 200);
      if ((await readResponse.text()) !== sentinelContent) {
        throw new ObsidianVaultTransportError('invalid_response');
      }
    } catch (error) {
      operationFailure = error;
    } finally {
      cleanupProven = await this.cleanupSentinelWithoutNegotiation(sentinelPath);
    }

    if (!cleanupProven) return { kind: 'cleanup_required', sentinelPath };
    if (operationFailure) throw operationFailure;
    return { kind: 'verified', sentinelPath };
  }

  async cleanupSentinel(sentinelPath: string): Promise<boolean> {
    await this.negotiate();
    if (!SENTINEL_PATTERN.test(sentinelPath)) {
      throw new ObsidianVaultTransportError('invalid_response');
    }
    return this.cleanupSentinelWithoutNegotiation(sentinelPath);
  }

  private async negotiateCompatibility(): Promise<ObsidianVaultCapabilities> {
    const response = await this.safeRequest('/');
    requireStatus(response, 200);
    const payload = await safeJson(response);
    const pluginVersion = readPluginVersion(payload);

    if (pluginVersion !== SUPPORTED_OBSIDIAN_PLUGIN_VERSION) {
      throw new ObsidianVaultTransportError('unsupported_version');
    }

    return {
      pluginVersion: SUPPORTED_OBSIDIAN_PLUGIN_VERSION,
      markdownPatchVersion: SUPPORTED_MARKDOWN_PATCH_VERSION,
    };
  }

  private async cleanupSentinelWithoutNegotiation(sentinelPath: string): Promise<boolean> {
    try {
      const deleteResponse = await this.safeVaultRequest(sentinelPath, {
        method: 'DELETE',
        query: { permanent: 'true' },
      });
      if (deleteResponse.status !== 204 && deleteResponse.status !== 404) return false;

      const absenceResponse = await this.safeVaultRequest(sentinelPath, {
        headers: { Accept: 'text/markdown' },
      });
      return absenceResponse.status === 404;
    } catch {
      return false;
    }
  }

  private async safeVaultRequest(
    vaultRelPath: string,
    options: Parameters<ObsidianApiClient['requestVaultFile']>[1],
  ): Promise<ObsidianApiResponse> {
    try {
      return await this.client.requestVaultFile(vaultRelPath, options);
    } catch {
      throw new ObsidianVaultTransportError('unavailable');
    }
  }

  private async safeRequest(path: string): Promise<ObsidianApiResponse> {
    try {
      return await this.client.request(path);
    } catch {
      throw new ObsidianVaultTransportError('unavailable');
    }
  }
}

function requireStatus(response: ObsidianApiResponse, ...expected: readonly number[]): void {
  if (!response.ok) throw statusError(response.status);
  if (!expected.includes(response.status)) {
    throw new ObsidianVaultTransportError('invalid_response', response.status);
  }
}

async function readDocumentMapRevision(response: ObsidianApiResponse): Promise<string> {
  const payload = await safeJson(response);
  if (!isRecord(payload) || typeof payload['version'] !== 'string') {
    throw new ObsidianVaultTransportError('invalid_response');
  }
  const revision = payload['version'];
  if (revision.length === 0) throw new ObsidianVaultTransportError('invalid_response');
  return revision;
}

function readPluginVersion(payload: unknown): string | undefined {
  if (!isRecord(payload) || !isRecord(payload['versions'])) return undefined;
  const version = payload['versions']['self'];
  return typeof version === 'string' ? version : undefined;
}

async function safeJson(response: ObsidianApiResponse): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new ObsidianVaultTransportError('invalid_response');
  }
}

function statusError(status: number): ObsidianVaultTransportError {
  if (status === 401) return new ObsidianVaultTransportError('unauthorized', status);
  if (status === 403 || status === 405) {
    return new ObsidianVaultTransportError('read_only', status);
  }
  if (status === 404) return new ObsidianVaultTransportError('not_found', status);
  if (status === 412) return new ObsidianVaultTransportError('conflict', status);
  if (status >= 500 || status === 0) {
    return new ObsidianVaultTransportError('unavailable', status);
  }
  return new ObsidianVaultTransportError('invalid_response', status);
}

function errorMessage(kind: ObsidianVaultTransportErrorKind): string {
  switch (kind) {
    case 'not_found':
      return 'Obsidian Vault resource was not found';
    case 'unauthorized':
      return 'Obsidian Vault authentication failed';
    case 'conflict':
      return 'Obsidian Vault document revision conflicted';
    case 'read_only':
      return 'Obsidian Vault rejected the write';
    case 'unavailable':
      return 'Obsidian Vault transport is unavailable';
    case 'unsupported_version':
      return 'Obsidian Vault protocol version is unsupported';
    case 'invalid_response':
      return 'Obsidian Vault returned an invalid response';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
