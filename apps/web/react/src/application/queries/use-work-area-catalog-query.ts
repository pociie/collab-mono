import { useQuery } from '@tanstack/react-query';
import type { WorkAreaCatalogDto, WorkAreaDto } from '@collab/team-contracts';

const TEAM_BASE = '/team' as const;

async function fetchWorkAreaCatalog(teamId: string): Promise<WorkAreaCatalogDto> {
  const res = await fetch(`${TEAM_BASE}/work-areas?teamId=${encodeURIComponent(teamId)}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Work area catalog fetch failed: ${res.status}`);
  return res.json() as Promise<WorkAreaCatalogDto>;
}

export function useWorkAreaCatalogQuery(teamId: string | undefined) {
  return useQuery({
    queryKey: ['work-area-catalog', teamId] as const,
    queryFn: () => fetchWorkAreaCatalog(teamId!),
    enabled: Boolean(teamId),
    staleTime: 5 * 60 * 1000,
  });
}

export type { WorkAreaDto };
