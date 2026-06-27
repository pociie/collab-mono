import { createPluginCatalogService } from './composition/create-plugin-catalog-service.js';
import { createTeamHttpActivationReader } from './adapters/outbound/http/team-http-activation-reader.js';
import { createPluginCatalogGrpcAdapter } from './adapters/inbound/grpc/plugin-catalog-grpc-adapter.js';
import { SERVER_PLUGIN_CATALOG } from './domain/plugin-catalog.js';
import type { PluginCatalogGrpcHandler } from './adapters/inbound/grpc/plugin-catalog-grpc-adapter.js';

export type { PluginCatalogService } from './composition/create-plugin-catalog-service.js';
export { createPluginCatalogService } from './composition/create-plugin-catalog-service.js';
export { createPersonalSettingsPluginAdapter } from './adapters/outbound/personal-settings/personal-settings-plugin-adapter.js';

export interface PluginCatalogEngineOptions {
  teamServiceUrl: string;
}

export interface PluginCatalogEngine {
  grpcHandler: PluginCatalogGrpcHandler;
}

/**
 * Composition root for the standalone plugin catalog gRPC service.
 *
 * Wiring:
 *   team HTTP endpoint (raw slotPluginMap)
 *     → PluginActivationReader
 *     → GetSlotPluginMapUseCase (filters by serviceId)
 *     → gRPC adapter (maps domain → proto response)
 */
export function createPluginCatalogEngine(
  options: PluginCatalogEngineOptions,
): PluginCatalogEngine {
  const activationReader = createTeamHttpActivationReader({
    teamServiceUrl: options.teamServiceUrl,
  });

  const service = createPluginCatalogService({ activationReader });

  const grpcHandler = createPluginCatalogGrpcAdapter(
    service.getSlotPluginMap,
    SERVER_PLUGIN_CATALOG,
  );

  return { grpcHandler };
}
