import { httpJson } from '@/application/http/http-client.js';
import { defineResource } from './refreshable-resource.js';
import type {
  StorageAdapterKind,
  StorageEndpointStatusDto,
  StorageMergedStatusDto,
} from '@collab/app-admin';

export type AdapterKind = StorageAdapterKind;

export type MergedStorageStatus = StorageMergedStatusDto;

export const TEAM_STORAGE_STATUS_API = '/team-admin/storage' as const;
export const WORKSPACE_STORAGE_STATUS_API = '/workspace-admin/storage' as const;

export interface StorageStatusScope {
  scope: 'global';
}

export async function fetchStorageStatus(): Promise<MergedStorageStatus> {
  const [teamEndpoint, workspaceEndpoint] = await Promise.all([
    httpJson<StorageEndpointStatusDto>(TEAM_STORAGE_STATUS_API, {
      cache: 'no-store',
      errorMessage: '팀 저장소 상태를 불러오지 못했습니다.',
    }),
    httpJson<StorageEndpointStatusDto>(WORKSPACE_STORAGE_STATUS_API, {
      cache: 'no-store',
      errorMessage: '워크스페이스 저장소 상태를 불러오지 못했습니다.',
    }),
  ]);

  return {
    current: teamEndpoint.current,
    available: teamEndpoint.available.filter(adapter =>
      workspaceEndpoint.available.includes(adapter),
    ),
    endpoints: {
      team: teamEndpoint,
      workspace: workspaceEndpoint,
    },
    configured: {
      obsidian: teamEndpoint.configured.obsidian && workspaceEndpoint.configured.obsidian,
      notion: teamEndpoint.configured.notion && workspaceEndpoint.configured.notion,
    },
    counts: {
      teams: teamEndpoint.itemCount,
      documents: workspaceEndpoint.itemCount,
    },
    errors: [teamEndpoint.error, workspaceEndpoint.error].filter((error): error is string =>
      Boolean(error),
    ),
  };
}

export const storageStatusResource = defineResource<StorageStatusScope, MergedStorageStatus>({
  queryKey: () => ['storage-status'] as const,

  load() {
    return fetchStorageStatus();
  },

  apply(_snapshot, _scope) {},

  revisionOf: () => undefined,
});
