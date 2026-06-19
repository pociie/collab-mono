/**
 * Outbound port: reads the raw slotPluginMap for a user from persistent storage.
 * Implemented by adapters (Phase 1: PersonalSettingsService, Phase 2: dedicated store).
 */
export interface PluginActivationReader {
  readByUser(userId: string): Promise<Record<string, string[]>>;
}
