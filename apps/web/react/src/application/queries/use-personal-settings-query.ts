import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PersonalSettingsDto, UpdatePersonalSettingsDto } from '@collab/team-contracts';

const TEAM_BASE = '/team' as const;

async function fetchPersonalSettings(userId: string): Promise<PersonalSettingsDto> {
  const res = await fetch(`${TEAM_BASE}/personal-settings?userId=${encodeURIComponent(userId)}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Personal settings fetch failed: ${res.status}`);
  return res.json() as Promise<PersonalSettingsDto>;
}

async function patchPersonalSettings(dto: UpdatePersonalSettingsDto): Promise<PersonalSettingsDto> {
  const res = await fetch(`${TEAM_BASE}/personal-settings`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Personal settings update failed: ${res.status}`);
  return res.json() as Promise<PersonalSettingsDto>;
}

export function personalSettingsQueryKey(userId: string) {
  return ['personal-settings', userId] as const;
}

export function usePersonalSettingsQuery(userId: string | undefined) {
  return useQuery({
    queryKey: personalSettingsQueryKey(userId ?? ''),
    queryFn: () => fetchPersonalSettings(userId!),
    enabled: Boolean(userId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdatePersonalSettings(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: patchPersonalSettings,
    onSuccess: (data) => {
      queryClient.setQueryData(personalSettingsQueryKey(userId), data);
    },
  });
}
