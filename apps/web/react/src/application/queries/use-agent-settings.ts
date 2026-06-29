import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  TeamAgentSettingsDto,
  PersonalAgentSettingsDto,
} from '@collab/team-contracts';
import { httpJson } from '@/application/http/http-client.js';
import {
  personalAgentSettingsResource,
  teamAgentSettingsResource,
} from '@/application/resources/agent-settings-resource.js';
import { useResourceQuery } from './use-resource-query.js';

const TEAM_BASE = '/team' as const;
const AGENT_SETTINGS_POLL_MS = 5_000;

async function patchTeamAgentSettings(
  teamId: string,
  body: Partial<TeamAgentSettingsDto>,
): Promise<TeamAgentSettingsDto> {
  return httpJson<TeamAgentSettingsDto>(`${TEAM_BASE}/agent-settings?teamId=${encodeURIComponent(teamId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    errorMessage: '팀 에이전트 설정을 저장하지 못했습니다.',
  });
}

async function patchPersonalAgentSettings(
  userId: string,
  body: Partial<PersonalAgentSettingsDto>,
): Promise<PersonalAgentSettingsDto> {
  return httpJson<PersonalAgentSettingsDto>(`${TEAM_BASE}/personal-agent-settings?userId=${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    errorMessage: '개인 에이전트 설정을 저장하지 못했습니다.',
  });
}

export function teamAgentSettingsQueryKey(teamId: string) {
  return teamAgentSettingsResource.queryKey({ teamId });
}

export function personalAgentSettingsQueryKey(userId: string) {
  return personalAgentSettingsResource.queryKey({ userId });
}

export function useTeamAgentSettings(teamId: string | undefined) {
  return useResourceQuery(
    teamAgentSettingsResource,
    teamId ? { teamId } : undefined,
    {
      disabledKey: teamAgentSettingsQueryKey(''),
      enabled: Boolean(teamId),
      staleTime: 0,
      refetchInterval: AGENT_SETTINGS_POLL_MS,
      refetchIntervalInBackground: true,
    },
  );
}

export function usePersonalAgentSettings(userId: string | undefined) {
  return useResourceQuery(
    personalAgentSettingsResource,
    userId ? { userId } : undefined,
    {
      disabledKey: personalAgentSettingsQueryKey(''),
      enabled: Boolean(userId),
      staleTime: 0,
      refetchInterval: AGENT_SETTINGS_POLL_MS,
      refetchIntervalInBackground: true,
    },
  );
}

export function useUpdateTeamAgentSettings(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<TeamAgentSettingsDto>) => patchTeamAgentSettings(teamId, body),
    onSuccess: data => {
      queryClient.setQueryData(teamAgentSettingsQueryKey(teamId), data);
    },
  });
}

export function useUpdatePersonalAgentSettings(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<PersonalAgentSettingsDto>) => patchPersonalAgentSettings(userId, body),
    onSuccess: data => {
      queryClient.setQueryData(personalAgentSettingsQueryKey(userId), data);
    },
  });
}
