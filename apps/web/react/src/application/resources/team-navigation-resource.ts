/**
 * Team Navigation RefreshableResource — Phase 6 item 3 (SSD-14, SSD-26)
 *
 * Loads TeamNavigationDto for the sidebar team/project selector.
 * Scope is keyed by activeTeamId (may be undefined on first load).
 *
 * The `apply()` method is a stub until useProjectWorkspaceStore is implemented
 * in Phase 6 item 6 (it will sync teams/projects into the store).
 */

import {
  parseTeamNavigation,
  type TeamNavigationDto,
} from '@collab/team-contracts';
import { httpJson } from '@/application/http/http-client.js';
import { defineResource } from './refreshable-resource.js';

export interface TeamNavigationScope {
  activeTeamId?: string;
}

export const teamNavigationResource = defineResource<
  TeamNavigationScope,
  TeamNavigationDto
>({
  queryKey: ({ activeTeamId }) =>
    ['team-navigation', activeTeamId ?? null] as const,

  async load({ activeTeamId }) {
    const query = activeTeamId
      ? `?activeTeamId=${encodeURIComponent(activeTeamId)}`
      : '';
    return parseTeamNavigation(await httpJson<unknown>(
      `/team/navigation${query}`,
      { cache: 'no-store', errorMessage: '팀 내비게이션을 불러오지 못했습니다.' },
    ));
  },

  // TeamNavigationDto is for the sidebar team switcher only; entity tables are
  // populated exclusively via projectWorkspaceResource.apply() → hydrateFromSnapshot.
  apply(_snapshot, _scope) {},

  // Navigation has no revision; always apply on successful load.
  revisionOf: () => undefined,
});
