import { useQuery } from '@tanstack/react-query';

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
  const res = await fetch(`${TEAM_ADMIN_BASE}/bootstrap`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Bootstrap fetch failed: ${res.status}`);
  return res.json() as Promise<BootstrapResult>;
}

export function useBootstrapQuery() {
  return useQuery({
    queryKey: ['bootstrap'],
    queryFn: fetchBootstrap,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
