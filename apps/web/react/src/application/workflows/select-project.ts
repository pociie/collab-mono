/**
 * select-project workflow — Phase 6 item 5 (SSD-26)
 *
 * Updates the user's activeTeamId and activeProjectId in Personal Settings,
 * then refreshes the workspace snapshot and invalidates RSC slots.
 *
 * The store (Phase 6 item 6) will validate the project belongs to the team
 * and auto-select the first valid project via hydrateFromSnapshot.
 */

import { parsePersonalSettings, type PersonalSettingsDto } from '@collab/team-contracts';
import { defineMutation } from '../mutations/application-mutation.js';
import { refresh } from '../mutations/effects/refresh.js';
import { revalidateRsc } from '../mutations/effects/revalidate-rsc.js';
import {
  projectWorkspaceResource,
  type ProjectWorkspaceScope,
} from '../resources/project-workspace-resource.js';
import { personalSettingsResource } from '../resources/personal-settings-resource.js';

export interface SelectProjectInput {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
}

function scopeOf(input: SelectProjectInput): ProjectWorkspaceScope {
  return { teamId: input.activeTeamId, projectId: input.activeProjectId, userId: input.userId };
}

export const selectProjectWorkflow = defineMutation<SelectProjectInput, PersonalSettingsDto>({
  async execute({ userId, activeTeamId, activeProjectId }) {
    const res = await fetch('/team/personal-settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, activeTeamId, activeProjectId }),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Select project failed: ${res.status}`);
    return parsePersonalSettings(await res.json());
  },

  afterCommit: [
    refresh(personalSettingsResource, ({ input }) => ({ userId: input.userId })),
    refresh(projectWorkspaceResource, ({ input }) => scopeOf(input)),
    revalidateRsc(projectWorkspaceResource, ({ input }) => scopeOf(input)),
  ],
});

export interface SelectTeamInput {
  userId: string;
  activeTeamId: string;
  // activeProjectId is intentionally omitted: the server resolves the first
  // valid project for the new team and returns it in the response.
}

export const selectTeamWorkflow = defineMutation<SelectTeamInput, PersonalSettingsDto>({
  async execute({ userId, activeTeamId }) {
    const res = await fetch('/team/personal-settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, activeTeamId }),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Select team failed: ${res.status}`);
    return parsePersonalSettings(await res.json());
  },

  afterCommit: [
    refresh(personalSettingsResource, ({ input }) => ({ userId: input.userId })),
    // Use server-resolved projectId (output) for the workspace scope.
    refresh(
      projectWorkspaceResource,
      ({ input, output }) => ({
        teamId: input.activeTeamId,
        projectId: output.activeProjectId,
        userId: input.userId,
      }),
    ),
    revalidateRsc(
      projectWorkspaceResource,
      ({ input, output }) => ({
        teamId: input.activeTeamId,
        projectId: output.activeProjectId,
        userId: input.userId,
      }),
    ),
  ],
});
