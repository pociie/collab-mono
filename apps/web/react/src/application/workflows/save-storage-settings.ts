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
import { storageStatusResource } from '../resources/storage-status-resource.js';
import { httpVoid } from '@/application/http/http-client.js';
import {
  establishDirectDashboardSession,
  refreshAuthSessionContext,
} from '@/application/queries/use-session-query.js';
import { personalSettingsResource } from '../resources/personal-settings-resource.js';
import { DIRECT_DASHBOARD_ENABLED } from '@/application/runtime/direct-dashboard.js';

// ── 공유 이펙트 ────────────────────────────────────────────────────────────────

/**
 * 저장소 설정 변경 후 team / workspace 관련 React Query 캐시를
 * 무효화하고 storage status query를 갱신한다.
 *
 * The authority projection is reread from the server, then only the selected
 * principal/team/project resources are invalidated. If the projection itself
 * changed, refreshAuthSessionContext clears all stale principal context first.
 */
function invalidateStorageState<I, O>(): MutationEffect<I, O> {
  return {
    async run({ runtime, input }) {
      const scopedInput = input as { scope?: ProjectWorkspaceScope };
      const scope = scopedInput.scope;
      if (DIRECT_DASHBOARD_ENABLED) {
        await establishDirectDashboardSession(runtime.queryClient);
      } else {
        await refreshAuthSessionContext(runtime.queryClient);
      }
      if (scope?.userId) {
        await runtime.queryClient.invalidateQueries({
          queryKey: personalSettingsResource.queryKey({ userId: scope.userId }),
        });
      }
      // storageGeneration 증가 → 모든 RemoteSlot이 새 query key로 재요청
      runtime.invalidateRscStorage();
      await runtime.queryClient.invalidateQueries({
        queryKey: storageStatusResource.queryKey({ scope: 'global' }),
      });
    },
  };
}

function whenWorkspaceScopeExists<I extends { scope: ProjectWorkspaceScope }, O>(
  effect: MutationEffect<I, O>,
): MutationEffect<I, O> {
  return {
    async run(context) {
      const { teamId, projectId, userId } = context.input.scope;
      if (!teamId || !projectId || !userId) return;
      await effect.run(context);
    },
  };
}

const TEAM_API = '/team-admin' as const;
const WORKSPACE_API = '/workspace-admin' as const;

async function postJson(url: string, body: object, errorMessage: string): Promise<void> {
  await httpVoid(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    errorMessage,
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
    if (apiKey) {
      const body = { adapter: 'obsidian', obsidianApiUrl: apiUrl, obsidianApiKey: apiKey };
      await Promise.all([
        postJson(`${TEAM_API}/storage/configure`, body, '팀 저장소 설정을 저장하지 못했습니다.'),
        postJson(
          `${WORKSPACE_API}/storage/configure`,
          body,
          '워크스페이스 저장소 설정을 저장하지 못했습니다.',
        ),
      ]);
    }

    if (activate) {
      await Promise.all([
        postJson(
          `${TEAM_API}/storage`,
          { adapter: 'obsidian' },
          '팀 저장소 어댑터를 전환하지 못했습니다.',
        ),
        postJson(
          `${WORKSPACE_API}/storage`,
          { adapter: 'obsidian' },
          '워크스페이스 저장소 어댑터를 전환하지 못했습니다.',
        ),
      ]);
    }
  },

  afterCommit: [
    synchronize('team', () => ({})),
    synchronize('workspace', () => ({})),
    refresh(storageStatusResource, () => ({ scope: 'global' })),
    whenWorkspaceScopeExists(
      refresh(teamNavigationResource, ({ input }) => ({ activeTeamId: input.scope.teamId })),
    ),
    whenWorkspaceScopeExists(
      refresh(workAreaCatalogResource, ({ input }) => ({ teamId: input.scope.teamId })),
    ),
    whenWorkspaceScopeExists(refresh(projectWorkspaceResource, ({ input }) => input.scope)),
    whenWorkspaceScopeExists(revalidateRsc(projectWorkspaceResource, ({ input }) => input.scope)),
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
    if (notionToken) {
      await Promise.all([
        postJson(
          `${TEAM_API}/storage/configure`,
          {
            adapter: 'notion',
            notionToken,
            ...(notionTeamsDbId ? { notionTeamsDbId } : {}),
          },
          '팀 Notion 설정을 저장하지 못했습니다.',
        ),
        postJson(
          `${WORKSPACE_API}/storage/configure`,
          {
            adapter: 'notion',
            notionToken,
            ...(notionDocumentsDbId ? { notionDocumentsDbId } : {}),
          },
          '워크스페이스 Notion 설정을 저장하지 못했습니다.',
        ),
      ]);
    }

    if (activate) {
      await Promise.all([
        postJson(
          `${TEAM_API}/storage`,
          { adapter: 'notion' },
          '팀 저장소 어댑터를 전환하지 못했습니다.',
        ),
        postJson(
          `${WORKSPACE_API}/storage`,
          { adapter: 'notion' },
          '워크스페이스 저장소 어댑터를 전환하지 못했습니다.',
        ),
      ]);
    }
  },

  afterCommit: [
    synchronize('team', () => ({})),
    synchronize('workspace', () => ({})),
    refresh(storageStatusResource, () => ({ scope: 'global' })),
    whenWorkspaceScopeExists(
      refresh(teamNavigationResource, ({ input }) => ({ activeTeamId: input.scope.teamId })),
    ),
    whenWorkspaceScopeExists(
      refresh(workAreaCatalogResource, ({ input }) => ({ teamId: input.scope.teamId })),
    ),
    whenWorkspaceScopeExists(refresh(projectWorkspaceResource, ({ input }) => input.scope)),
    whenWorkspaceScopeExists(revalidateRsc(projectWorkspaceResource, ({ input }) => input.scope)),
    invalidateStorageState(),
  ],
});
