import type { WorkspaceViewerSettingsReader } from '@collab/app-workspace-api';
import type { TeamServiceClient } from '@collab/app-team-api';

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
