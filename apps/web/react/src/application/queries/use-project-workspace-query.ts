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
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';
import { projectWorkspaceResource } from '@/application/resources/project-workspace-resource.js';
import { personalSettingsResource } from '@/application/resources/personal-settings-resource.js';
import { syncTeamIdToUrl } from '@/stores/workspace-url-state.js';

export function useWorkspaceLoader(userId: string | undefined): void {
  const effectiveUserId = userId ?? '';

  // ── Step 1: personal settings → activeTeamId + activeProjectId in store ───
  const settingsQuery = useQuery({
    queryKey: personalSettingsResource.queryKey({ userId: effectiveUserId }),
    queryFn: () => personalSettingsResource.load({ userId: effectiveUserId }),
    enabled: Boolean(userId),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const settingsData = settingsQuery.data;
  useEffect(() => {
    if (!settingsData) return;
    personalSettingsResource.apply(settingsData, { userId: effectiveUserId });
  }, [settingsData, effectiveUserId]);

  // ── Step 2: workspace snapshot → full entity hydration ────────────────────
  // Read IDs from store; they are populated after hydratePersonalSettings runs.
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);

  useEffect(() => {
    if (!activeTeamId) return;
    syncTeamIdToUrl(activeTeamId);
  }, [activeTeamId]);

  const workspaceScope = useMemo(
    () => ({ teamId: activeTeamId, projectId: activeProjectId, userId: effectiveUserId }),
    [activeTeamId, activeProjectId, effectiveUserId],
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
