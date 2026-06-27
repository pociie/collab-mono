import {
  parseWorkAreaCatalog,
  type WorkAreaCatalogDto,
} from '@collab/team-contracts';
import { defineResource } from './refreshable-resource.js';

export interface WorkAreaCatalogScope {
  teamId: string;
}

export const workAreaCatalogResource = defineResource<
  WorkAreaCatalogScope,
  WorkAreaCatalogDto
>({
  queryKey: ({ teamId }) => ['work-area-catalog', teamId] as const,

  async load({ teamId }) {
    const res = await fetch(
      `/team/work-areas?teamId=${encodeURIComponent(teamId)}`,
      { cache: 'no-store' },
    );
    if (!res.ok) throw new Error(`Work area catalog fetch failed: ${res.status}`);
    return parseWorkAreaCatalog(await res.json());
  },

  apply(_snapshot, _scope) {},

  revisionOf: () => undefined,
});
