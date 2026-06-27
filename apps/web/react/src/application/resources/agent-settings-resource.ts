import type {
  PersonalAgentSettingsDto,
  TeamAgentSettingsDto,
} from '@collab/team-contracts';
import { httpJson } from '@/application/http/http-client.js';
import { defineResource } from './refreshable-resource.js';

export interface TeamAgentSettingsScope {
  teamId: string;
}

export interface PersonalAgentSettingsScope {
  userId: string;
}

export const teamAgentSettingsResource = defineResource<
  TeamAgentSettingsScope,
  TeamAgentSettingsDto
>({
  queryKey: ({ teamId }) => ['agent-settings', 'team', teamId] as const,

  load({ teamId }) {
    return httpJson<TeamAgentSettingsDto>(
      `/team/agent-settings?teamId=${encodeURIComponent(teamId)}`,
      { cache: 'no-store', errorMessage: '팀 에이전트 설정을 불러오지 못했습니다.' },
    );
  },

  apply(_snapshot, _scope) {},

  revisionOf: () => undefined,
});

export const personalAgentSettingsResource = defineResource<
  PersonalAgentSettingsScope,
  PersonalAgentSettingsDto
>({
  queryKey: ({ userId }) => ['agent-settings', 'personal', userId] as const,

  load({ userId }) {
    return httpJson<PersonalAgentSettingsDto>(
      `/team/personal-agent-settings?userId=${encodeURIComponent(userId)}`,
      { cache: 'no-store', errorMessage: '개인 에이전트 설정을 불러오지 못했습니다.' },
    );
  },

  apply(_snapshot, _scope) {},

  revisionOf: () => undefined,
});
