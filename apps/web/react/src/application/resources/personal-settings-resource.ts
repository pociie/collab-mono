/**
 * Personal Settings RefreshableResource — Phase 6 item 3 (SSD-14, SSD-26)
 *
 * Loads PersonalSettingsDto for a given userId. Personal settings have no
 * revision concept; revisionOf returns undefined so the refresh effect always
 * calls apply() after a successful load.
 *
 * The `apply()` method is a stub until useProjectWorkspaceStore is implemented
 * in Phase 6 item 6 (it will sync personalContext into the store).
 */

import {
  parsePersonalSettings,
  type PersonalSettingsDto,
} from '@collab/team-contracts';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';
import { httpJson } from '@/application/http/http-client.js';
import { defineResource } from './refreshable-resource.js';

export interface PersonalSettingsScope {
  userId: string;
}

export const personalSettingsResource = defineResource<
  PersonalSettingsScope,
  PersonalSettingsDto
>({
  queryKey: ({ userId }) => ['personal-settings', userId] as const,

  async load({ userId }) {
    return parsePersonalSettings(await httpJson<unknown>(
      `/team/personal-settings?userId=${encodeURIComponent(userId)}`,
      { cache: 'no-store', errorMessage: '개인 설정을 불러오지 못했습니다.' },
    ));
  },

  apply(settings, _scope) {
    useProjectWorkspaceStore.getState().hydratePersonalSettings(settings);
  },

  // Personal settings have no server-side revision.
  revisionOf: () => undefined,
});
