import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdatePersonalSettingsDto } from '@collab/app-admin';
import type { PersonalSettingsDto } from '@collab/app-admin';
import { parsePersonalSettings } from '@collab/app-admin';
import { httpJson } from '@/application/http/http-client.js';
import { personalSettingsResource } from '@/application/resources/personal-settings-resource.js';
import { useResourceQuery } from './use-resource-query.js';

const TEAM_BASE = '/team' as const;

async function patchPersonalSettings(dto: UpdatePersonalSettingsDto): Promise<PersonalSettingsDto> {
  const { userId: _compatibilityActorId, ...settings } = dto;
  return parsePersonalSettings(
    await httpJson<unknown>(`${TEAM_BASE}/personal-settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
      cache: 'no-store',
      errorMessage: '개인 설정을 저장하지 못했습니다.',
    }),
  );
}

export function personalSettingsQueryKey(userId: string) {
  return personalSettingsResource.queryKey({ userId });
}

export function usePersonalSettingsQuery(userId: string | undefined) {
  return useResourceQuery(personalSettingsResource, userId ? { userId } : undefined, {
    disabledKey: personalSettingsQueryKey(''),
    enabled: Boolean(userId),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdatePersonalSettings(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: patchPersonalSettings,
    onSuccess: data => {
      queryClient.setQueryData(personalSettingsQueryKey(userId), data);
    },
  });
}
