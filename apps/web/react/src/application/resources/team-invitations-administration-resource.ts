import type { TeamInvitationsAdministrationDto } from '@collab/app-admin/inbound';
import { httpJson } from '@/application/http/http-client.js';
import { defineResource } from './refreshable-resource.js';

export interface TeamInvitationsAdministrationScope {
  readonly teamId: string;
}

export const teamInvitationsAdministrationResource = defineResource<
  TeamInvitationsAdministrationScope,
  TeamInvitationsAdministrationDto
>({
  queryKey: ({ teamId }) => ['team-invitations', teamId] as const,

  load: ({ teamId }) =>
    httpJson<TeamInvitationsAdministrationDto>(
      `/admin/teams/${encodeURIComponent(teamId)}/invitations`,
      {
        cache: 'no-store',
        errorMessage: '초대 목록을 불러오지 못했습니다.',
      },
    ),

  apply() {},
  revisionOf: () => undefined,
});
