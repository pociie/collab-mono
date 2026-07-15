import { useQuery } from '@tanstack/react-query';
import { parseTeamDashboardSummary, type TeamDashboardSummaryDto } from '@collab/app-team-api';
import { httpJson } from '@/application/http/http-client.js';

export function teamDashboardSummaryQueryKey(teamId: string | undefined) {
  return ['team-dashboard-summary', teamId ?? ''] as const;
}

export function useTeamDashboardSummaryQuery(teamId: string | undefined) {
  return useQuery<TeamDashboardSummaryDto>({
    queryKey: teamDashboardSummaryQueryKey(teamId),
    queryFn: async () =>
      parseTeamDashboardSummary(
        await httpJson<unknown>(
          `/team/dashboard-summary?teamId=${encodeURIComponent(teamId ?? '')}`,
          { cache: 'no-store', errorMessage: '팀 대시보드 요약을 불러오지 못했습니다.' },
        ),
      ),
    enabled: Boolean(teamId),
    staleTime: 60_000,
  });
}
