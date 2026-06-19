import { useQuery } from '@tanstack/react-query';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { missionExecutionResource } from '@/application/resources/mission-execution-resource';

export function useMissionExecutionQuery() {
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const selectedMissionId = useProjectWorkspaceStore(s => s.selectedMissionId);

  const scope = {
    teamId: activeTeamId,
    projectId: activeProjectId,
    missionId: selectedMissionId ?? '',
  };

  return useQuery({
    queryKey: missionExecutionResource.queryKey(scope),
    queryFn: () => missionExecutionResource.load(scope),
    enabled: Boolean(activeTeamId && activeProjectId && selectedMissionId),
    staleTime: 30_000,
  });
}
