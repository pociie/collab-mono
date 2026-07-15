import type { RuntimeEnvPort } from '../../ports/outbound/runtime-env-port.js';
import type { ToolRegistryPort } from '../../ports/outbound/tool-registry-port.js';
import type { ToolCatalogEntry } from '../../../read-model.js';
import { listCompatibleSurfaces } from '../list-compatible-surfaces/list-compatible-surfaces.js';
import { resolveToolInterfaceReadiness } from '../resolve-tool-interface-readiness/resolve-tool-interface-readiness.js';
import { resolveToolServiceReadiness } from '../resolve-tool-service-readiness/resolve-tool-service-readiness.js';

export function listToolCatalog(
  registry: ToolRegistryPort,
  env: RuntimeEnvPort,
): ToolCatalogEntry[] {
  const tools = registry.listTools();
  const surfaces = registry.listSurfaces();

  return tools.map(tool => {
    const compatibleSurfaces = listCompatibleSurfaces(tool, surfaces);
    return {
      tool,
      compatibleSurfaces,
      readiness: resolveToolInterfaceReadiness(tool, undefined),
      serviceReadiness: resolveToolServiceReadiness(tool, undefined, env),
    };
  });
}
