import { createGetSlotPluginMapUseCase } from '../application/use-cases/get-slot-plugin-map.js';
import type { PluginActivationReader } from '../application/ports/outbound/plugin-activation-reader.js';
import type { GetSlotPluginMapUseCase } from '../application/use-cases/get-slot-plugin-map.js';

export interface PluginCatalogService {
  getSlotPluginMap: GetSlotPluginMapUseCase;
}

/**
 * Composes the plugin catalog use cases with their infrastructure adapters.
 *
 * In NestJS: wire deps in the provider factory, not in the module constructor,
 * so this factory stays framework-agnostic.
 */
export function createPluginCatalogService(deps: {
  activationReader: PluginActivationReader;
}): PluginCatalogService {
  return {
    getSlotPluginMap: createGetSlotPluginMapUseCase({ activationReader: deps.activationReader }),
  };
}
