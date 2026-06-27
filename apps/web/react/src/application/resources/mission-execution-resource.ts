import {
  parseMissionWorkspaceSummary,
  type MissionWorkspaceSummaryDto,
} from '@collab/workspace-contracts';
import { defineResource } from './refreshable-resource.js';

export interface MissionExecutionScope {
  teamId: string;
  projectId: string;
  missionId: string;
}

export const missionExecutionResource = defineResource<
  MissionExecutionScope,
  MissionWorkspaceSummaryDto
>({
  queryKey: ({ teamId, projectId, missionId }) =>
    ['workspace-execution', teamId, projectId, missionId] as const,

  async load({ missionId }) {
    const params = new URLSearchParams({ missionId });
    const res = await fetch(`/workspace/mission-summary?${params.toString()}`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Mission execution fetch failed: ${res.status}`);
    return parseMissionWorkspaceSummary(await res.json());
  },

  apply(_dto, _scope) {
    // React Query owns this data — not mirrored to Zustand
  },

  revisionOf: () => undefined,

  rscEndpoints: ({ teamId, projectId, missionId }) => [
    `/rsc/workspace-execution?teamId=${teamId}&projectId=${projectId}&missionId=${missionId}`,
  ],
});
