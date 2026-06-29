import { useCallback } from 'react';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { selectWorkspaceTeam } from '@/stores/project-workspace-updates';
import { syncTeamIdToUrl } from '@/stores/workspace-url-state';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { selectTeamWorkflow } from '@/application/workflows/select-project';

export function useTeamSelection() {
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const executor = useMutationExecutor();

  const selectTeam = useCallback(
    (teamId: string) => {
      const selected = selectWorkspaceTeam(teamId);
      if (!selected) return;

      syncTeamIdToUrl(teamId);
      if (currentUserId) {
        void executor.runSettled(selectTeamWorkflow, {
          userId: currentUserId,
          activeTeamId: teamId,
        });
      }
    },
    [currentUserId, executor],
  );

  return { activeTeamId, selectTeam };
}
