import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { missionExecutionResource } from '@/application/resources/mission-execution-resource';
import { useResourceQuery } from './use-resource-query.js';

export function useMissionExecutionQuery() {
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);

  const scope = activeTeamId && activeProjectId && selectedMissionId
    ? { teamId: activeTeamId, projectId: activeProjectId, missionId: selectedMissionId }
    : undefined;

  return useResourceQuery(
    missionExecutionResource,
    scope,
    {
      disabledKey: missionExecutionResource.queryKey({
        teamId: activeTeamId,
        projectId: activeProjectId,
        missionId: selectedMissionId ?? '',
      }),
      staleTime: 30_000,
    },
  );
}
