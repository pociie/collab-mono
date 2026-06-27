import type { WorkAreaDto } from '@collab/team-contracts';
import { workAreaCatalogResource } from '@/application/resources/work-area-catalog-resource.js';
import { useResourceQuery } from './use-resource-query.js';

export function useWorkAreaCatalogQuery(teamId: string | undefined) {
  return useResourceQuery(
    workAreaCatalogResource,
    teamId ? { teamId } : undefined,
    {
      disabledKey: workAreaCatalogResource.queryKey({ teamId: '' }),
      enabled: Boolean(teamId),
      staleTime: 5 * 60 * 1000,
    },
  );
}

export type { WorkAreaDto };
