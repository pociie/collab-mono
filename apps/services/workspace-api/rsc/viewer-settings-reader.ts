import type { WorkspaceViewerSettingsReader } from '@collab/feature-workspace-model/rsc';
import type { TeamServiceClient } from '@collab/team-contracts/client';

/**
 * Adapter: implements WorkspaceViewerSettingsReader by calling the team HTTP
 * service's GET /team/plugin-settings endpoint.
 *
 * serviceId is hardcoded to 'workspace.rsc' — the team service filters to only
 * the slots belonging to this RSC service.
 */
export function createWorkspaceViewerSettingsReader(
  teamClient: TeamServiceClient,
): WorkspaceViewerSettingsReader {
  return {
    async read(userId) {
      if (!userId) return { slotPluginMap: {} };
      try {
        const result = await teamClient.getPluginSettings(userId, 'workspace.rsc');
        return { slotPluginMap: result.slotPluginMap };
      } catch {
        return { slotPluginMap: {} };
      }
    },
  };
}
