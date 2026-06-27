/**
 * Project Workspace RefreshableResource — Phase 6 item 3 (SSD-14, SSD-26)
 *
 * Loads the combined ProjectWorkspaceSnapshotDto from the workspace service.
 * The `apply()` method is a stub until useProjectWorkspaceStore is implemented
 * in Phase 6 item 6.
 */

import {
  parseProjectWorkspaceSnapshot,
  type ProjectWorkspaceSnapshotDto,
} from '@collab/workspace-contracts';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';
import { defineResource } from './refreshable-resource.js';

export interface ProjectWorkspaceScope {
  teamId: string;
  projectId: string;
  userId: string;
}

export const projectWorkspaceResource = defineResource<
  ProjectWorkspaceScope,
  ProjectWorkspaceSnapshotDto
>({
  queryKey: ({ teamId, projectId, userId }) =>
    ['project-workspace', teamId, projectId, userId] as const,

  async load({ teamId, projectId, userId }) {
    const params = new URLSearchParams({ teamId, projectId, userId });
    const res = await fetch(`/workspace/project-snapshot?${params.toString()}`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Project workspace snapshot fetch failed: ${res.status}`);
    return parseProjectWorkspaceSnapshot(await res.json());
  },

  apply(snapshot, _scope) {
    useProjectWorkspaceStore.getState().hydrateFromSnapshot(snapshot);
  },

  revisionOf: (snapshot) => snapshot.revision,

  rscEndpoints: ({ teamId, projectId }) => [
    `/rsc/dashboard-overview?teamId=${teamId}&projectId=${projectId}`,
    `/rsc/mission-board?teamId=${teamId}&projectId=${projectId}`,
  ],
});
