import { useMemo } from 'react';
import { useSessionQuery } from '@/application/queries/use-session-query.js';
import {
  hasRuntimeStorageManagementAccess,
  projectTeamSessionAuthority,
} from './session-authority.js';
import { DIRECT_DASHBOARD_ENABLED } from '@/application/runtime/direct-dashboard.js';

export function useTeamSessionAuthority(teamId: string | undefined) {
  const session = useSessionQuery();
  return useMemo(() => projectTeamSessionAuthority(session.data, teamId), [session.data, teamId]);
}

export function useCanManageStorage(): boolean {
  const session = useSessionQuery();
  return hasRuntimeStorageManagementAccess(session.data, DIRECT_DASHBOARD_ENABLED);
}
