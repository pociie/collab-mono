import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  teamInvitationsAdministrationResource,
  type TeamInvitationsAdministrationScope,
} from '@/application/resources/team-invitations-administration-resource.js';
import { useResourceQuery } from './use-resource-query.js';
import {
  teamMembersAdministrationResource,
  type TeamMembersAdministrationScope,
} from '@/application/resources/team-members-administration-resource.js';

const DISABLED_INVITATIONS_KEY = ['team-invitations', 'disabled'] as const;
const DISABLED_MEMBERS_KEY = ['team-members-administration', 'disabled'] as const;

export function useTeamMembersAdministrationQuery(
  teamId: string | undefined,
  canManageMembers: boolean,
) {
  const queryClient = useQueryClient();
  const previousTeamIdRef = useRef(teamId);
  const scope: TeamMembersAdministrationScope | undefined =
    teamId && canManageMembers ? { teamId } : undefined;

  useEffect(() => {
    const previousTeamId = previousTeamIdRef.current;
    previousTeamIdRef.current = teamId;
    if (!previousTeamId || previousTeamId === teamId) return;
    void queryClient.cancelQueries({ queryKey: ['team-members-administration', previousTeamId] });
    queryClient.removeQueries({ queryKey: ['team-members-administration', previousTeamId] });
  }, [queryClient, teamId]);

  useEffect(() => {
    if (!teamId || canManageMembers) return;
    void queryClient.cancelQueries({ queryKey: ['team-members-administration', teamId] });
    queryClient.removeQueries({ queryKey: ['team-members-administration', teamId] });
  }, [canManageMembers, queryClient, teamId]);

  return useResourceQuery(teamMembersAdministrationResource, scope, {
    disabledKey: DISABLED_MEMBERS_KEY,
    staleTime: 0,
    retry: 1,
  });
}

export function useTeamInvitationsAdministrationQuery(
  teamId: string | undefined,
  canManageInvitations: boolean,
) {
  const queryClient = useQueryClient();
  const previousTeamIdRef = useRef(teamId);
  const scope: TeamInvitationsAdministrationScope | undefined =
    teamId && canManageInvitations ? { teamId } : undefined;

  useEffect(() => {
    const previousTeamId = previousTeamIdRef.current;
    previousTeamIdRef.current = teamId;
    if (!previousTeamId || previousTeamId === teamId) return;
    void queryClient.cancelQueries({ queryKey: ['team-invitations', previousTeamId] });
    queryClient.removeQueries({ queryKey: ['team-invitations', previousTeamId] });
  }, [queryClient, teamId]);

  useEffect(() => {
    if (!teamId || canManageInvitations) return;
    void queryClient.cancelQueries({ queryKey: ['team-invitations', teamId] });
    queryClient.removeQueries({ queryKey: ['team-invitations', teamId] });
  }, [canManageInvitations, queryClient, teamId]);

  return useResourceQuery(teamInvitationsAdministrationResource, scope, {
    disabledKey: DISABLED_INVITATIONS_KEY,
    staleTime: 0,
    retry: 1,
  });
}
