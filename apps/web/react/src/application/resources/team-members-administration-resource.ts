import { AppError } from '@/application/errors/app-error.js';
import { httpJson } from '@/application/http/http-client.js';
import { defineResource } from './refreshable-resource.js';

export type TeamMemberRole = 'owner' | 'member' | 'observer';

export interface TeamMemberAdministrationItem {
  readonly userId: string;
  readonly displayName?: string;
  readonly title?: string;
  readonly role: TeamMemberRole;
  readonly allowedRoleTransitions: readonly TeamMemberRole[];
  readonly canRemove: boolean;
}

export interface TeamMembersAdministrationSnapshot {
  readonly members: readonly TeamMemberAdministrationItem[];
}

export interface TeamMembersAdministrationScope {
  readonly teamId: string;
}

export const teamMembersAdministrationResource = defineResource<
  TeamMembersAdministrationScope,
  TeamMembersAdministrationSnapshot
>({
  queryKey: ({ teamId }) => ['team-members-administration', teamId] as const,
  load: async ({ teamId }) => {
    const payload = await httpJson<unknown>(`/admin/teams/${encodeURIComponent(teamId)}/members`, {
      cache: 'no-store',
      errorMessage: '멤버 목록을 불러오지 못했습니다.',
    });
    return parseTeamMembersAdministration(payload);
  },
  apply() {},
  revisionOf: () => undefined,
});

export function parseTeamMembersAdministration(
  payload: unknown,
): TeamMembersAdministrationSnapshot {
  if (!isRecord(payload) || !Array.isArray(payload.members)) throw invalidMemberResponse();
  return { members: payload.members.map(parseMember) };
}

function parseMember(value: unknown): TeamMemberAdministrationItem {
  if (
    !isRecord(value) ||
    typeof value.userId !== 'string' ||
    !isRole(value.role) ||
    !Array.isArray(value.allowedRoleTransitions) ||
    !value.allowedRoleTransitions.every(isRole) ||
    typeof value.canRemove !== 'boolean' ||
    (value.displayName !== undefined && typeof value.displayName !== 'string') ||
    (value.title !== undefined && typeof value.title !== 'string')
  ) {
    throw invalidMemberResponse();
  }
  return {
    userId: value.userId,
    displayName: value.displayName,
    title: value.title,
    role: value.role,
    allowedRoleTransitions: value.allowedRoleTransitions,
    canRemove: value.canRemove,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRole(value: unknown): value is TeamMemberRole {
  return value === 'owner' || value === 'member' || value === 'observer';
}

function invalidMemberResponse(): AppError {
  return new AppError({
    kind: 'validation',
    message: '멤버 목록 응답을 확인하지 못했습니다.',
    retryable: true,
  });
}
