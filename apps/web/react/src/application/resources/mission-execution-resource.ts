import { parseMissionWorkspaceSummary, type MissionWorkspaceSummaryDto } from '@collab/app-board';
import { httpJson } from '@/application/http/http-client.js';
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
    return parseMissionWorkspaceSummary(
      await httpJson<unknown>(`/workspace/mission-summary?${params.toString()}`, {
        cache: 'no-store',
        errorMessage: '미션 실행 상태를 불러오지 못했습니다.',
      }),
    );
  },

  apply(_dto, _scope) {
    // React Query owns this data — not mirrored to Zustand
  },

  revisionOf: () => undefined,

  rscEndpoints: ({ teamId, projectId, missionId }) => [
    `/rsc/workspace-execution?teamId=${teamId}&projectId=${projectId}&missionId=${missionId}`,
  ],
});
