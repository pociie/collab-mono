import type { PluginActivationReader } from '../../../application/ports/outbound/plugin-activation-reader.js';

/**
 * Phase 1 adapter: reads slotPluginMap from a PersonalSettings provider.
 * Accepts a generic reader fn so this package stays decoupled from NestJS
 * and from apps/services/team-api internals.
 */
export function createPersonalSettingsPluginAdapter(deps: {
  readSlotPluginMap(userId: string): Promise<Record<string, string[]>>;
}): PluginActivationReader {
  return {
    readByUser: deps.readSlotPluginMap,
  };
}
