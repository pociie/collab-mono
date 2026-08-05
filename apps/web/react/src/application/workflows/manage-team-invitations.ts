import type {
  InvitationRecoveryResultDto,
  IssueInvitationRequestDto,
  OneTimeInvitationCodeDto,
  RevisionGuardDto,
  TeamInvitationAdministrationItemDto,
} from '@collab/app-admin/inbound';
import type { QueryClient } from '@tanstack/react-query';
import { httpJson } from '@/application/http/http-client.js';
import { refreshAuthSessionContext } from '@/application/queries/use-session-query.js';

function invitationUrl(teamId: string, suffix = ''): string {
  return `/admin/teams/${encodeURIComponent(teamId)}/invitations${suffix}`;
}

function invitePath(inviteId: string, suffix = ''): string {
  return `/${encodeURIComponent(inviteId)}${suffix}`;
}

const JSON_HEADERS = { 'content-type': 'application/json' } as const;

export function issueTeamInvitation(
  teamId: string,
  input: IssueInvitationRequestDto,
): Promise<OneTimeInvitationCodeDto> {
  return httpJson<OneTimeInvitationCodeDto>(invitationUrl(teamId), {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(input),
    cache: 'no-store',
    errorMessage: '초대를 만들지 못했습니다.',
  });
}

export function rotateTeamInvitation(
  teamId: string,
  inviteId: string,
  guard: RevisionGuardDto,
): Promise<OneTimeInvitationCodeDto> {
  return httpJson<OneTimeInvitationCodeDto>(
    invitationUrl(teamId, invitePath(inviteId, '/rotate')),
    {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(guard),
      cache: 'no-store',
      errorMessage: '초대 코드를 교체하지 못했습니다.',
    },
  );
}

export function revokeTeamInvitation(
  teamId: string,
  inviteId: string,
  guard: RevisionGuardDto,
): Promise<TeamInvitationAdministrationItemDto> {
  return httpJson<TeamInvitationAdministrationItemDto>(
    invitationUrl(teamId, invitePath(inviteId)),
    {
      method: 'DELETE',
      headers: JSON_HEADERS,
      body: JSON.stringify(guard),
      cache: 'no-store',
      errorMessage: '초대를 취소하지 못했습니다.',
    },
  );
}

export function recoverTeamInvitation(
  teamId: string,
  inviteId: string,
  guard: RevisionGuardDto,
): Promise<InvitationRecoveryResultDto> {
  return httpJson<InvitationRecoveryResultDto>(
    invitationUrl(teamId, invitePath(inviteId, '/recover')),
    {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(guard),
      cache: 'no-store',
      errorMessage: '초대 참여 상태를 확인하지 못했습니다.',
    },
  );
}

export async function refreshTeamInvitations(queryClient: QueryClient, teamId: string) {
  await queryClient.invalidateQueries({ queryKey: ['team-invitations', teamId] });
}

export async function refreshRecoveredMembershipContext(queryClient: QueryClient, teamId: string) {
  await refreshAuthSessionContext(queryClient);
  await Promise.all([
    refreshTeamInvitations(queryClient, teamId),
    queryClient.invalidateQueries({ queryKey: ['personal-settings'] }),
    queryClient.invalidateQueries({ queryKey: ['team-navigation'] }),
    queryClient.invalidateQueries({ queryKey: ['team-dashboard-summary'] }),
    queryClient.invalidateQueries({ queryKey: ['work-area-catalog'] }),
    queryClient.invalidateQueries({ queryKey: ['team-members', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['project-workspace'] }),
    queryClient.invalidateQueries({ queryKey: ['workspace-revision'] }),
    queryClient.invalidateQueries({ queryKey: ['rsc-slot'] }),
  ]);
}

export function clearForbiddenTeamInvitations(queryClient: QueryClient, teamId: string) {
  void queryClient.cancelQueries({ queryKey: ['team-invitations', teamId] });
  queryClient.removeQueries({ queryKey: ['team-invitations', teamId] });
}
