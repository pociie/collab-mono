/**
 * Storage settings save workflows — Phase 6 item 5 (SSD-26)
 *
 * After credentials are saved and the adapter is optionally switched,
 * both services sync their snapshots and the project workspace RSC slots
 * are invalidated so they re-fetch fresh data.
 *
 * Replaces the clearSlotCache() + collab:storage-saved CustomEvent pattern
 * from storage-store.ts (to be removed in Phase 6 item 15).
 */

import { defineMutation, type MutationEffect } from '../mutations/application-mutation.js';
import { synchronize } from '../mutations/effects/synchronize.js';
import { refresh } from '../mutations/effects/refresh.js';
import { revalidateRsc } from '../mutations/effects/revalidate-rsc.js';
import {
  projectWorkspaceResource,
  type ProjectWorkspaceScope,
} from '../resources/project-workspace-resource.js';
import { teamNavigationResource } from '../resources/team-navigation-resource.js';
import { workAreaCatalogResource } from '../resources/work-area-catalog-resource.js';
import { useStorageStore } from '@/pages/preset/store/storage-store.js';

// ── 공유 이펙트 ────────────────────────────────────────────────────────────────

/**
 * 저장소 설정 변경 후 team / workspace 관련 React Query 캐시를
 * 무효화하고 storage-store Zustand 상태를 갱신한다.
 *
 * invalidateQueries prefix 범위:
 *   ['bootstrap']          — 어댑터 변경 시 bootstrap 재검증
 *   ['team-navigation']    — useNavigationQuery 포함 모든 팀 내비 variant
 *   ['work-area-catalog']  — 팀 ID와 무관하게 모든 작업 범주 캐시
 *   ['workspace-revision'] — revision 폴러 리셋 → 즉시 재확인
 */
function invalidateStorageState<I, O>(): MutationEffect<I, O> {
  return {
    async run({ runtime }) {
      // Bootstrap 재검증 → useWorkspaceLoader 3단계 체인 재실행
      await runtime.queryClient.invalidateQueries({ queryKey: ['bootstrap'] });
      // Personal settings 캐시 무효화 → 어댑터 변경 후 신규 데이터 반영
      await runtime.queryClient.invalidateQueries({ queryKey: ['personal-settings'] });
      // storageGeneration 증가 → 모든 RemoteSlot이 새 query key로 재요청
      runtime.invalidateRscStorage();
      await useStorageStore.getState().loadStatus();
    },
  };
}

const TEAM_API = '/team-admin' as const;
const WORKSPACE_API = '/workspace-admin' as const;

async function postJson(url: string, body: object): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
}

// ── Obsidian ──────────────────────────────────────────────────────────────────

export interface SaveObsidianInput {
  kind: 'obsidian';
  apiUrl: string;
  apiKey: string;
  activate: boolean;
  /** Current user context — needed to refresh the workspace after save. */
  scope: ProjectWorkspaceScope;
}

export const saveObsidianSettingsWorkflow = defineMutation<SaveObsidianInput, void>({
  async execute({ apiUrl, apiKey, activate }) {
    const body = { adapter: 'obsidian', obsidianApiUrl: apiUrl, obsidianApiKey: apiKey };
    const [teamRes, wsRes] = await Promise.all([
      postJson(`${TEAM_API}/storage/configure`, body),
      postJson(`${WORKSPACE_API}/storage/configure`, body),
    ]);
    if (!teamRes.ok) throw new Error(`Team storage configure failed: ${teamRes.status}`);
    if (!wsRes.ok) throw new Error(`Workspace storage configure failed: ${wsRes.status}`);

    if (activate) {
      const [swTeam, swWs] = await Promise.all([
        postJson(`${TEAM_API}/storage`, { adapter: 'obsidian' }),
        postJson(`${WORKSPACE_API}/storage`, { adapter: 'obsidian' }),
      ]);
      if (!swTeam.ok) throw new Error(`Team adapter switch failed: ${swTeam.status}`);
      if (!swWs.ok) throw new Error(`Workspace adapter switch failed: ${swWs.status}`);
    }
  },

  afterCommit: [
    synchronize('team', () => ({})),
    synchronize('workspace', () => ({})),
    refresh(teamNavigationResource, ({ input }) => ({ activeTeamId: input.scope.teamId })),
    refresh(workAreaCatalogResource, ({ input }) => ({ teamId: input.scope.teamId ?? '' })),
    refresh(projectWorkspaceResource, ({ input }) => input.scope),
    revalidateRsc(projectWorkspaceResource, ({ input }) => input.scope),
    invalidateStorageState(),
  ],
});

// ── Notion ────────────────────────────────────────────────────────────────────

export interface SaveNotionInput {
  kind: 'notion';
  notionToken: string;
  notionTeamsDbId: string;
  notionDocumentsDbId: string;
  activate: boolean;
  scope: ProjectWorkspaceScope;
}

export const saveNotionSettingsWorkflow = defineMutation<SaveNotionInput, void>({
  async execute({ notionToken, notionTeamsDbId, notionDocumentsDbId, activate }) {
    const [teamRes, wsRes] = await Promise.all([
      postJson(`${TEAM_API}/storage/configure`, {
        adapter: 'notion',
        notionToken,
        // 빈 문자열이면 전송하지 않아 기존 설정값(env 포함)을 보존
        ...(notionTeamsDbId ? { notionTeamsDbId } : {}),
      }),
      postJson(`${WORKSPACE_API}/storage/configure`, {
        adapter: 'notion',
        notionToken,
        ...(notionDocumentsDbId ? { notionDocumentsDbId } : {}),
      }),
    ]);
    if (!teamRes.ok) throw new Error(`Team storage configure failed: ${teamRes.status}`);
    if (!wsRes.ok) throw new Error(`Workspace storage configure failed: ${wsRes.status}`);

    if (activate) {
      const [swTeam, swWs] = await Promise.all([
        postJson(`${TEAM_API}/storage`, { adapter: 'notion' }),
        postJson(`${WORKSPACE_API}/storage`, { adapter: 'notion' }),
      ]);
      if (!swTeam.ok) throw new Error(`Team adapter switch failed: ${swTeam.status}`);
      if (!swWs.ok) throw new Error(`Workspace adapter switch failed: ${swWs.status}`);
    }
  },

  afterCommit: [
    synchronize('team', () => ({})),
    synchronize('workspace', () => ({})),
    refresh(teamNavigationResource, ({ input }) => ({ activeTeamId: input.scope.teamId })),
    refresh(workAreaCatalogResource, ({ input }) => ({ teamId: input.scope.teamId ?? '' })),
    refresh(projectWorkspaceResource, ({ input }) => input.scope),
    revalidateRsc(projectWorkspaceResource, ({ input }) => input.scope),
    invalidateStorageState(),
  ],
});
