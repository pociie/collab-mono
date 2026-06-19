import { createGetSlotPluginMapUseCase } from '../application/use-cases/get-slot-plugin-map.js';
import type { PluginActivationReader } from '../application/ports/outbound/plugin-activation-reader.js';
import type { GetSlotPluginMapUseCase } from '../application/use-cases/get-slot-plugin-map.js';

export interface PluginSettingsSidecar {
  getSlotPluginMap: GetSlotPluginMapUseCase;
}

/**
 * Composes the plugin settings use cases with their infrastructure adapters.
 * Mirrors the createReportSidecar pattern in services/report/composition/.
 *
 * In NestJS: wire deps in the provider factory, not in the module constructor,
 * so this factory stays framework-agnostic.
 */
export function createPluginSettingsSidecar(deps: {
  activationReader: PluginActivationReader;
}): PluginSettingsSidecar {
  return {
    getSlotPluginMap: createGetSlotPluginMapUseCase({ activationReader: deps.activationReader }),
  };
}
