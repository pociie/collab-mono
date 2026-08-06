import type { QueryClient } from '@tanstack/react-query';
import { httpJson, httpVoid } from '@/application/http/http-client.js';
import { refreshAuthSessionContext } from '@/application/queries/use-session-query.js';
import type { TeamMemberRole } from '@/application/resources/team-members-administration-resource.js';

const JSON_HEADERS = { 'content-type': 'application/json' } as const;

function memberUrl(teamId: string, userId: string): string {
  return `/admin/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}`;
}

export async function changeTeamMember(
  teamId: string,
  userId: string,
  role: TeamMemberRole,
): Promise<void> {
  await httpJson<unknown>(memberUrl(teamId, userId), {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify({ role }),
    cache: 'no-store',
    errorMessage: '멤버 역할을 변경하지 못했습니다.',
  });
}

export function removeTeamMember(teamId: string, userId: string): Promise<void> {
  return httpVoid(memberUrl(teamId, userId), {
    method: 'DELETE',
    cache: 'no-store',
    errorMessage: '멤버를 제거하지 못했습니다.',
  });
}

export async function refreshTeamMembershipContext(queryClient: QueryClient, teamId: string) {
  await refreshAuthSessionContext(queryClient);
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['team-members-administration', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['team-members', teamId] }),
    queryClient.invalidateQueries({ queryKey: ['team-navigation'] }),
    queryClient.invalidateQueries({ queryKey: ['team-dashboard-summary'] }),
    queryClient.invalidateQueries({ queryKey: ['work-area-catalog'] }),
    queryClient.invalidateQueries({ queryKey: ['project-workspace'] }),
    queryClient.invalidateQueries({ queryKey: ['workspace-revision'] }),
    queryClient.invalidateQueries({ queryKey: ['rsc-slot'] }),
  ]);
}

export async function clearForbiddenTeamMembers(queryClient: QueryClient, teamId: string) {
  await queryClient.cancelQueries({ queryKey: ['team-members-administration', teamId] });
  queryClient.removeQueries({ queryKey: ['team-members-administration', teamId] });
}
