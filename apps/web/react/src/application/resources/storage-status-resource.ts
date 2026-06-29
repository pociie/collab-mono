import { httpJson } from '@/application/http/http-client.js';
import { defineResource } from './refreshable-resource.js';

export type AdapterKind = 'obsidian' | 'notion';

export interface ServiceStorageStatus {
  current: AdapterKind;
  available: AdapterKind[];
  obsidianApiUrl?: string;
  obsidianConfigured: boolean;
  notionConfigured: boolean;
  notionDocumentsUrl?: string;
  revision?: string;
  lastSyncedAt?: string;
  teamCount?: number;
  documentCount?: number;
  refreshMs?: number;
  error?: string;
}

export interface MergedStorageStatus {
  current: AdapterKind;
  available: AdapterKind[];
  obsidianApiUrl?: string;
  obsidianConfigured: boolean;
  notionConfigured: boolean;
  notionDocumentsUrl?: string;
  lastSyncedAt?: string;
  teamCount?: number;
  documentCount?: number;
  error?: string;
}

export const TEAM_STORAGE_STATUS_API = '/team-admin/storage' as const;
export const WORKSPACE_STORAGE_STATUS_API = '/workspace-admin/storage' as const;

export interface StorageStatusScope {
  scope: 'global';
}

export async function fetchStorageStatus(): Promise<MergedStorageStatus> {
  const [team, workspace] = await Promise.all([
    httpJson<ServiceStorageStatus>(TEAM_STORAGE_STATUS_API, {
      cache: 'no-store',
      errorMessage: '팀 저장소 상태를 불러오지 못했습니다.',
    }),
    httpJson<ServiceStorageStatus>(WORKSPACE_STORAGE_STATUS_API, {
      cache: 'no-store',
      errorMessage: '워크스페이스 저장소 상태를 불러오지 못했습니다.',
    }),
  ]);

  return {
    current: team.current,
    available: team.available.filter(adapter => workspace.available.includes(adapter)),
    obsidianApiUrl: team.obsidianApiUrl || workspace.obsidianApiUrl,
    obsidianConfigured: team.obsidianConfigured && workspace.obsidianConfigured,
    notionConfigured: team.notionConfigured && workspace.notionConfigured,
    notionDocumentsUrl: workspace.notionDocumentsUrl || team.notionDocumentsUrl,
    lastSyncedAt: workspace.lastSyncedAt || team.lastSyncedAt,
    teamCount: team.teamCount,
    documentCount: workspace.documentCount,
    error: [team.error, workspace.error].filter(Boolean).join(' · ') || undefined,
  };
}

export const storageStatusResource = defineResource<
  StorageStatusScope,
  MergedStorageStatus
>({
  queryKey: () => ['storage-status'] as const,

  load() {
    return fetchStorageStatus();
  },

  apply(_snapshot, _scope) {},

  revisionOf: () => undefined,
});
