/**
 * update-personal-settings workflow — Phase 6 item 5 (SSD-26)
 *
 * Updates the user's personal settings (role and/or assigned work areas)
 * and refreshes the workspace snapshot to reflect the new effective work area set.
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

export interface UpdatePersonalSettingsInput {
  userId: string;
  /** Needed to build the workspace scope for resource refresh. */
  scope: ProjectWorkspaceScope;
  assignedWorkAreaIds?: string[];
  role?: string;
}

export const updatePersonalSettingsWorkflow = defineMutation<
  UpdatePersonalSettingsInput,
  PersonalSettingsDto
>({
  async execute({ userId, assignedWorkAreaIds, role }) {
    const res = await fetch('/team/personal-settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, assignedWorkAreaIds, role }),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Update personal settings failed: ${res.status}`);
    return parsePersonalSettings(await res.json());
  },

  afterCommit: [
    refresh(personalSettingsResource, ({ input }) => ({ userId: input.userId })),
    refresh(projectWorkspaceResource, ({ input }) => input.scope),
    revalidateRsc(projectWorkspaceResource, ({ input }) => input.scope),
  ],
});
