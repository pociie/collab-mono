import { join } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export type WorkspaceRuntimeStorageAdapter = 'obsidian' | 'notion';

export interface WorkspaceRuntimeModuleOptions {
  readonly collabRoot?: string;
  readonly defaultStorageAdapter?: WorkspaceRuntimeStorageAdapter;
  readonly defaultTeamId?: string;
  readonly bootstrapOnStart?: boolean;
}

export interface ResolvedWorkspaceRuntimeModuleOptions
  extends Omit<WorkspaceRuntimeModuleOptions, 'collabRoot' | 'defaultStorageAdapter' | 'defaultTeamId' | 'bootstrapOnStart'> {
  readonly collabRoot: string;
  readonly defaultStorageAdapter?: WorkspaceRuntimeStorageAdapter;
  readonly defaultTeamId: string;
  readonly bootstrapOnStart: boolean;
}

export const WORKSPACE_RUNTIME_OPTIONS = Symbol('WORKSPACE_RUNTIME_OPTIONS');

const DEFAULT_COLLAB_ROOT = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../../',
);

export function resolveWorkspaceRuntimeOptions(
  options: WorkspaceRuntimeModuleOptions = {},
): ResolvedWorkspaceRuntimeModuleOptions {
  const collabRoot = options.collabRoot ?? process.env['COLLAB_ROOT'] ?? DEFAULT_COLLAB_ROOT;
  const envAdapter = process.env['STORAGE_ADAPTER'];
  const defaultStorageAdapter =
    envAdapter === 'notion' || envAdapter === 'obsidian'
      ? envAdapter
      : options.defaultStorageAdapter;

  return {
    ...options,
    collabRoot,
    defaultStorageAdapter,
    defaultTeamId: options.defaultTeamId ?? process.env['ACTIVE_TEAM_ID'] ?? 'product',
    bootstrapOnStart: options.bootstrapOnStart ?? true,
  };
}
