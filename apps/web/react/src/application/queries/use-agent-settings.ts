import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  TeamAgentSettingsDto,
  PersonalAgentSettingsDto,
} from '@collab/team-contracts';

const TEAM_BASE = '/team' as const;
const AGENT_SETTINGS_POLL_MS = 5_000;

async function fetchTeamAgentSettings(teamId: string): Promise<TeamAgentSettingsDto> {
  const res = await fetch(`${TEAM_BASE}/agent-settings?teamId=${encodeURIComponent(teamId)}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Agent settings fetch failed: ${res.status}`);
  return res.json() as Promise<TeamAgentSettingsDto>;
}

async function patchTeamAgentSettings(
  teamId: string,
  body: Partial<TeamAgentSettingsDto>,
): Promise<TeamAgentSettingsDto> {
  const res = await fetch(`${TEAM_BASE}/agent-settings?teamId=${encodeURIComponent(teamId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Agent settings update failed: ${res.status}`);
  return res.json() as Promise<TeamAgentSettingsDto>;
}

async function fetchPersonalAgentSettings(userId: string): Promise<PersonalAgentSettingsDto> {
  const res = await fetch(`${TEAM_BASE}/personal-agent-settings?userId=${encodeURIComponent(userId)}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Personal agent settings fetch failed: ${res.status}`);
  return res.json() as Promise<PersonalAgentSettingsDto>;
}

async function patchPersonalAgentSettings(
  userId: string,
  body: Partial<PersonalAgentSettingsDto>,
): Promise<PersonalAgentSettingsDto> {
  const res = await fetch(`${TEAM_BASE}/personal-agent-settings?userId=${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Personal agent settings update failed: ${res.status}`);
  return res.json() as Promise<PersonalAgentSettingsDto>;
}

export function teamAgentSettingsQueryKey(teamId: string) {
  return ['agent-settings', 'team', teamId] as const;
}

export function personalAgentSettingsQueryKey(userId: string) {
  return ['agent-settings', 'personal', userId] as const;
}

export function useTeamAgentSettings(teamId: string | undefined) {
  return useQuery({
    queryKey: teamAgentSettingsQueryKey(teamId ?? ''),
    queryFn: () => fetchTeamAgentSettings(teamId!),
    enabled: Boolean(teamId),
    staleTime: 0,
    refetchInterval: AGENT_SETTINGS_POLL_MS,
    refetchIntervalInBackground: true,
  });
}

export function usePersonalAgentSettings(userId: string | undefined) {
  return useQuery({
    queryKey: personalAgentSettingsQueryKey(userId ?? ''),
    queryFn: () => fetchPersonalAgentSettings(userId!),
    enabled: Boolean(userId),
    staleTime: 0,
    refetchInterval: AGENT_SETTINGS_POLL_MS,
    refetchIntervalInBackground: true,
  });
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
