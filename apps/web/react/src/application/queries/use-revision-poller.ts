import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store.js';
import { projectWorkspaceResource } from '@/application/resources/project-workspace-resource.js';
import { httpJson } from '@/application/http/http-client.js';
import { invalidateRscGeneration } from '@/lib/rsc/rsc-generation-store.js';

const POLL_MS = 30_000;

interface RevisionResponse {
  revision: string;
  syncedAt?: string;
}

async function fetchRevision(teamId: string): Promise<RevisionResponse> {
  return httpJson<RevisionResponse>(
    `/workspace/revision?teamId=${encodeURIComponent(teamId)}`,
    { cache: 'no-store', errorMessage: '워크스페이스 변경 이력을 확인하지 못했습니다.' },
  );
}

export function useRevisionPoller(): void {
  const teamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const projectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const userId = useProjectWorkspaceStore(s => s.currentUserId);
  const storeRevision = useProjectWorkspaceStore(s => s.revision);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['workspace-revision', teamId],
    queryFn: () => fetchRevision(teamId),
    enabled: Boolean(teamId),
    refetchInterval: POLL_MS,
    staleTime: POLL_MS - 5_000,
    retry: false,
  });

  useEffect(() => {
    if (!data || !teamId || !projectId || !userId) return;
    if (data.revision === 'unloaded' || data.revision === storeRevision) return;

    const scope = { teamId, projectId, userId };

    void queryClient.invalidateQueries({
      queryKey: projectWorkspaceResource.queryKey(scope),
    });

    const activeDocId = useWorkspaceDocumentUiStore.getState().activeDocumentId;
    const docParam = activeDocId ? `&docId=${encodeURIComponent(activeDocId)}` : '';
    invalidateRscGeneration(
      `/workspace.rsc?view=viewer&teamId=${encodeURIComponent(teamId)}&userId=${encodeURIComponent(userId)}${docParam}`,
    );
    invalidateRscGeneration(
      `/workspace.rsc?view=deadline&teamId=${encodeURIComponent(teamId)}`,
    );
  }, [data, storeRevision, teamId, projectId, userId, queryClient]);
}
