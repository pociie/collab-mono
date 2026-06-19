import type { PluginActivationReader } from '../../../application/ports/outbound/plugin-activation-reader.js';

/**
 * HTTP outbound adapter: reads the raw slotPluginMap from the team service.
 *
 * Calls GET /team/user-slot-plugin-map?userId=<id> which returns unfiltered data.
 * Filtering by serviceId is performed upstream in the use-case layer.
 */
export function createTeamHttpActivationReader(deps: {
  teamServiceUrl: string;
}): PluginActivationReader {
  return {
    async readByUser(userId) {
      try {
        const url = `${deps.teamServiceUrl}/team/user-slot-plugin-map?userId=${encodeURIComponent(userId)}`;
        const res = await fetch(url);
        if (!res.ok) return {};
        const data = await res.json() as { slotPluginMap?: Record<string, string[]> };
        return data.slotPluginMap ?? {};
      } catch {
        return {};
      }
    },
  };
}
