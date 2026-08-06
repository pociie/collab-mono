import {
  MCPServerStdio,
  MCPServerStreamableHttp,
  createMCPToolStaticFilter,
} from '@openai/agents';
import type { AgentMcp } from '../../../../domain/agent-definition/agent-definition.js';
import {
  runtimeFilesystemSandboxEnvironment,
  type RuntimeFilesystemSandboxPolicy,
} from '../../../../application/runtime-filesystem-sandbox.js';
import {
  runtimeMcpProjectionFor,
  runtimeToolProjectionEnvironment,
  type RuntimeToolProjection,
} from '../../../../application/runtime-tool-projection.js';
import type { MCPServerConfig } from './types.js';
import {
  requireEmptyProviderHostMcpNames,
} from '../../../../application/model-execution/provider-host-enforcement.js';

export const resolveMcpServers = async (
  mcpNames: AgentMcp[],
  registry: MCPServerConfig[],
  sandbox?: RuntimeFilesystemSandboxPolicy,
  toolProjection?: RuntimeToolProjection,
): Promise<{
  active: (MCPServerStdio | MCPServerStreamableHttp)[];
  failed: string[];
  close: () => Promise<void>;
}> => {
  requireEmptyProviderHostMcpNames('openai_mcp', mcpNames);
  const active: (MCPServerStdio | MCPServerStreamableHttp)[] = [];
  const failed: string[] = [];

  for (const name of mcpNames) {
    const config = registry.find(c => c.name === name);
    if (!config) { failed.push(name); continue; }
    const mcpProjection = runtimeMcpProjectionFor(toolProjection, config.name);
    if (mcpProjection?.status === 'blocked') {
      failed.push(name);
      continue;
    }

    try {
      let server: MCPServerStdio | MCPServerStreamableHttp;
      const toolFilter = mcpProjection
        ? createMCPToolStaticFilter({
            allowed: mcpProjection.status === 'enabled'
              ? [...(mcpProjection.allowedTools ?? [])]
              : [],
          })
        : undefined;
      const toolMetaResolver = mcpProjection
        ? () => ({
            collabRuntime: {
              serverName: mcpProjection.serverName,
              status: mcpProjection.status,
              requiredApproval: mcpProjection.approvalDescriptor,
              projectionId: toolProjection?.planId,
            },
          })
        : undefined;

      if (config.transport === 'stdio') {
        const env = {
          ...(config.env ?? {}),
          ...runtimeFilesystemSandboxEnvironment(sandbox),
          ...runtimeToolProjectionEnvironment(toolProjection),
        };
        server = new MCPServerStdio({
          name: config.name,
          command: config.command,
          args: config.args,
          env,
          ...(sandbox?.execution.cwd ? { cwd: sandbox.execution.cwd } : {}),
          ...(toolFilter ? { toolFilter } : {}),
          ...(toolMetaResolver ? { toolMetaResolver } : {}),
        });
      } else {
        server = new MCPServerStreamableHttp({
          name: config.name,
          url: config.url,
          ...(config.headers ? { requestInit: { headers: config.headers } } : {}),
          ...(toolFilter ? { toolFilter } : {}),
          ...(toolMetaResolver ? { toolMetaResolver } : {}),
        });
      }

      await server.connect();
      active.push(server);
    } catch {
      failed.push(name);
    }
  }

  return {
    active,
    failed,
    close: async () => {
      await Promise.allSettled(active.map(s => s.close()));
    },
  };
};
