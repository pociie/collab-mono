import { useCallback, type ReactNode } from 'react';
import { useWorkspaceUiStore } from '@/stores/useWorkspaceUiStore';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { selectTeamWorkflow } from '@/application/workflows/select-project';

// Provider is a no-op — state lives in Zustand stores.
// Kept for backwards compatibility with existing mount points in App.tsx.
export function TeamSelectionProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useTeamSelection() {
  const activeTeamId = useWorkspaceUiStore(s => s.activeTeamId);
  const selectTeamUrl = useWorkspaceUiStore(s => s.selectTeam);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const executor = useMutationExecutor();

  const selectTeam = useCallback(
    (teamId: string) => {
      // 1. Sync URL + localStorage immediately (backward compat until item 12)
      selectTeamUrl(teamId);
      // 2. Optimistic store update (no-op if entity tables not yet loaded)
      useProjectWorkspaceStore.getState().selectTeam(teamId);
      // 3. Persist to server and refresh workspace snapshot
      if (currentUserId) {
        executor
          .run(selectTeamWorkflow, { userId: currentUserId, activeTeamId: teamId })
          .catch(() => {});
      }
    },
    [selectTeamUrl, currentUserId, executor],
  );

  return { activeTeamId, selectTeam };
}
