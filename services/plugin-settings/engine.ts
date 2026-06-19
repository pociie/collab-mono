import { createPluginSettingsSidecar } from './composition/create-plugin-settings-sidecar.js';
import { createTeamHttpActivationReader } from './adapters/outbound/http/team-http-activation-reader.js';
import { createPluginSettingsGrpcAdapter } from './adapters/inbound/grpc/plugin-settings-grpc-adapter.js';
import { SERVER_PLUGIN_CATALOG } from './domain/plugin-catalog.js';
import type { PluginSettingsGrpcHandler } from './adapters/inbound/grpc/plugin-settings-grpc-adapter.js';

export interface PluginSettingsEngineOptions {
  teamServiceUrl: string;
}

export interface PluginSettingsEngine {
  grpcHandler: PluginSettingsGrpcHandler;
}

/**
 * Composition root for the standalone plugin-settings gRPC microservice.
 *
 * Wiring:
 *   team HTTP endpoint (raw slotPluginMap)
 *     → PluginActivationReader
 *     → GetSlotPluginMapUseCase (filters by serviceId)
 *     → gRPC adapter (maps domain → proto response)
 */
export function createPluginSettingsEngine(
  options: PluginSettingsEngineOptions,
): PluginSettingsEngine {
  const activationReader = createTeamHttpActivationReader({
    teamServiceUrl: options.teamServiceUrl,
  });

  const sidecar = createPluginSettingsSidecar({ activationReader });

  const grpcHandler = createPluginSettingsGrpcAdapter(
    sidecar.getSlotPluginMap,
    SERVER_PLUGIN_CATALOG,
  );

  return { grpcHandler };
}
