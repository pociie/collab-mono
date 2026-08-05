import { parseWorkAreaCatalog, type WorkAreaCatalogDto } from '@collab/app-admin';
import { httpJson } from '@/application/http/http-client.js';
import { defineResource } from './refreshable-resource.js';

export interface WorkAreaCatalogScope {
  teamId: string;
}

export const workAreaCatalogResource = defineResource<WorkAreaCatalogScope, WorkAreaCatalogDto>({
  queryKey: ({ teamId }) => ['work-area-catalog', teamId] as const,

  async load({ teamId }) {
    return parseWorkAreaCatalog(
      await httpJson<unknown>(`/team/work-areas?teamId=${encodeURIComponent(teamId)}`, {
        cache: 'no-store',
        errorMessage: '작업 범주를 불러오지 못했습니다.',
      }),
    );
  },

  apply(_snapshot, _scope) {},

  revisionOf: () => undefined,
});
