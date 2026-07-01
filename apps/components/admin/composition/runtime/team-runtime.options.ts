import { join } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export type TeamRuntimeStorageAdapter = 'obsidian' | 'notion';

export interface TeamRuntimeModuleOptions {
  readonly collabRoot?: string;
  readonly defaultStorageAdapter?: TeamRuntimeStorageAdapter;
  readonly bootstrapOnStart?: boolean;
}

export interface ResolvedTeamRuntimeModuleOptions
  extends Omit<TeamRuntimeModuleOptions, 'collabRoot' | 'defaultStorageAdapter' | 'bootstrapOnStart'> {
  readonly collabRoot: string;
  readonly defaultStorageAdapter?: TeamRuntimeStorageAdapter;
  readonly bootstrapOnStart: boolean;
}

export const TEAM_RUNTIME_OPTIONS = Symbol('TEAM_RUNTIME_OPTIONS');

const DEFAULT_COLLAB_ROOT = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../../',
);

export function resolveTeamRuntimeOptions(
  options: TeamRuntimeModuleOptions = {},
): ResolvedTeamRuntimeModuleOptions {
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
    bootstrapOnStart: options.bootstrapOnStart ?? true,
  };
}
