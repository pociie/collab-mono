import { useQuery } from '@tanstack/react-query';
import { httpJson } from '@/application/http/http-client.js';

const TEAM_ADMIN_BASE = '/team-admin' as const;

export interface BootstrapContext {
  activeUserId: string;
  activeTeamId: string;
  workloadCapacityDays?: number;
}

export interface BootstrapDiagnostic {
  code: string;
  detail?: string;
}

export type BootstrapResult =
  | { ok: true; context: BootstrapContext }
  | { ok: false; diagnostics: BootstrapDiagnostic[] };

async function fetchBootstrap(): Promise<BootstrapResult> {
  return httpJson<BootstrapResult>(
    `${TEAM_ADMIN_BASE}/bootstrap`,
    { cache: 'no-store', errorMessage: '앱 초기화 정보를 불러오지 못했습니다.' },
  );
}

export function useBootstrapQuery() {
  return useQuery({
    queryKey: ['bootstrap'],
    queryFn: fetchBootstrap,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
