import { useQuery } from '@tanstack/react-query';
import type { TeamNavigationDto } from '@collab/team-contracts';

const TEAM_BASE = '/team' as const;

async function fetchNavigation(): Promise<TeamNavigationDto> {
  const res = await fetch(`${TEAM_BASE}/navigation`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Navigation fetch failed: ${res.status}`);
  return res.json() as Promise<TeamNavigationDto>;
}

export function useNavigationQuery() {
  return useQuery({
    queryKey: ['team-navigation'],
    queryFn: fetchNavigation,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
