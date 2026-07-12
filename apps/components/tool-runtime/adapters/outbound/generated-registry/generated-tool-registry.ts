import type { ToolRegistryPort } from '../../../application/ports/outbound/tool-registry-port.js';
import { createToolRegistryFromManifestBundle } from '../../../application/use-cases/validate-tool-manifest/validate-tool-manifest.js';
import { GENERATED_TOOL_MANIFEST_BUNDLE } from '../../../generated/tool-registry.generated.js';

export function createGeneratedToolRegistry(): ToolRegistryPort {
  const registry = createToolRegistryFromManifestBundle(GENERATED_TOOL_MANIFEST_BUNDLE);

  if (registry.diagnostics.length > 0) {
    const message = registry.diagnostics
      .map(diagnostic => `${diagnostic.path}: ${diagnostic.message}`)
      .join('\n');
    throw new Error(`Invalid generated tool registry:\n${message}`);
  }

  return {
    listTools: () => [...registry.tools],
    listSurfaces: () => [...registry.surfaces],
  };
}
