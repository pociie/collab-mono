export type { PluginActivationReader } from './application/ports/outbound/plugin-activation-reader.js';
export type { GetSlotPluginMapQuery, SlotPluginMapResult, GetSlotPluginMapUseCase } from './application/use-cases/get-slot-plugin-map.js';
export type { PluginSettingsSidecar } from './composition/create-plugin-settings-sidecar.js';
export { createPluginSettingsSidecar } from './composition/create-plugin-settings-sidecar.js';
export { createPersonalSettingsPluginAdapter } from './adapters/outbound/personal-settings/personal-settings-plugin-adapter.js';
export { SERVER_PLUGIN_CATALOG, filterSlotPluginMapByService } from './domain/plugin-catalog.js';
export type { PluginCatalogEntry } from './domain/plugin-catalog.js';
