import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { McpDescriptorApprovalCache } from '../../../application/ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import type { McpDescriptorApprovalPin } from '../../../domain/prompt-run/index.js';

type CacheFile = {
  kind?: string;
  version?: number;
  pins?: McpDescriptorApprovalPin[];
};

type McpDescriptorApprovalPinIdentity = {
  agentId: string;
  serverName: string;
};

function cachePath(workspacePath: string | undefined): string | undefined {
  if (!workspacePath) return undefined;
  return resolve(workspacePath, '.collab', 'memory', 'mcp-descriptor-approvals.json');
}

function pinKey(pin: McpDescriptorApprovalPinIdentity): string {
  return `${pin.agentId}\u0000${pin.serverName}`;
}

async function readCache(path: string): Promise<McpDescriptorApprovalPin[]> {
  try {
    const parsed = JSON.parse(await readFile(path, 'utf-8')) as CacheFile;
    return Array.isArray(parsed.pins) ? parsed.pins : [];
  } catch {
    return [];
  }
}

async function readWorkspaceCache(
  workspacePath: string | undefined,
): Promise<McpDescriptorApprovalPin[]> {
  const canonical = cachePath(workspacePath);
  if (!canonical) return [];
  return readCache(canonical);
}

export function createFileMcpDescriptorApprovalCache(): McpDescriptorApprovalCache {
  return {
    async read(input): Promise<readonly McpDescriptorApprovalPin[]> {
      return readWorkspaceCache(input.workspacePath);
    },
    async write(input): Promise<void> {
      const path = cachePath(input.workspacePath);
      if (!path) return;
      const existing = await readWorkspaceCache(input.workspacePath);
      const merged = new Map(existing.map(pin => [pinKey(pin), pin]));
      for (const pin of input.pins) {
        merged.set(pinKey(pin), pin);
      }
      await mkdir(resolve(path, '..'), { recursive: true });
      await writeFile(
        path,
        `${JSON.stringify(
          {
            kind: 'collab-mcp-descriptor-approval-cache',
            version: 1,
            pins: [...merged.values()].sort((a, b) => pinKey(a).localeCompare(pinKey(b))),
          },
          null,
          2,
        )}\n`,
        'utf-8',
      );
    },
  };
}
