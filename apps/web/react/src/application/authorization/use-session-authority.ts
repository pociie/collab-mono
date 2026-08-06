import { useMemo } from 'react';
import { useSessionQuery } from '@/application/queries/use-session-query.js';
import {
  hasStorageManagementCapability,
  projectTeamSessionAuthority,
} from './session-authority.js';

export function useTeamSessionAuthority(teamId: string | undefined) {
  const session = useSessionQuery();
  return useMemo(() => projectTeamSessionAuthority(session.data, teamId), [session.data, teamId]);
}

export function useCanManageStorage(): boolean {
  const session = useSessionQuery();
  return hasStorageManagementCapability(session.data);
}
