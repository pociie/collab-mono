/**
 * useProjectWorkspaceQuery — Phase 6 item 14 (SSD-14)
 *
 * React Query hook that fetches the ProjectWorkspaceSnapshotDto and hydrates
 * useProjectWorkspaceStore via projectWorkspaceResource.apply().
 *
 * The hook is designed to be composed inside WorkspaceLoader which manages
 * the two-step initialization: personal settings → workspace snapshot.
 */

import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useBootstrapQuery } from './use-bootstrap-query.js';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';
import { projectWorkspaceResource } from '@/application/resources/project-workspace-resource.js';
import { personalSettingsResource } from '@/application/resources/personal-settings-resource.js';
import { syncTeamIdToUrl } from '@/stores/workspace-url-state.js';

export function useWorkspaceLoader(): void {
  // ── Step 1: bootstrap → userId ─────────────────────────────────────────────
  const { data: bootstrap } = useBootstrapQuery();
  const ctx = bootstrap?.ok ? bootstrap.context : undefined;
  const userId = ctx?.activeUserId ?? '';

  // ── Step 2: personal settings → activeTeamId + activeProjectId in store ───
  const settingsQuery = useQuery({
    queryKey: personalSettingsResource.queryKey({ userId }),
    queryFn: () => personalSettingsResource.load({ userId }),
    enabled: Boolean(userId),
    staleTime: 5 * 60 * 1000,
  });

  const settingsData = settingsQuery.data;
  useEffect(() => {
    if (!settingsData) return;
    personalSettingsResource.apply(settingsData, { userId });
  }, [settingsData, userId]);

  // ── Step 3: workspace snapshot → full entity hydration ────────────────────
  // Read IDs from store; they are populated after hydratePersonalSettings runs.
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);

  useEffect(() => {
    if (!activeTeamId) return;
    syncTeamIdToUrl(activeTeamId);
  }, [activeTeamId]);

  const workspaceScope = useMemo(
    () => ({ teamId: activeTeamId, projectId: activeProjectId, userId }),
    [activeTeamId, activeProjectId, userId],
  );

  const workspaceQuery = useQuery({
    queryKey: projectWorkspaceResource.queryKey(workspaceScope),
    queryFn: () => projectWorkspaceResource.load(workspaceScope),
    enabled: Boolean(activeTeamId && activeProjectId && userId),
    staleTime: 30_000,
  });

  const workspaceData = workspaceQuery.data;
  useEffect(() => {
    if (!workspaceData) return;
    projectWorkspaceResource.apply(workspaceData, workspaceScope);
  }, [workspaceData, workspaceScope]);
}
