import { McpClient } from '@strands-agents/sdk';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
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
import type { MCPServerConfig } from '../openai-agents/types.js';
import {
  requireEmptyProviderHostMcpNames,
} from '../../../../application/model-execution/provider-host-enforcement.js';

// AgentMcp[] + MCPServerConfig[] → McpClient[] (Strands tools 배열에 직접 전달)
export const resolveMcpClients = async (
  mcpNames: AgentMcp[],
  registry: MCPServerConfig[],
  sandbox?: RuntimeFilesystemSandboxPolicy,
  toolProjection?: RuntimeToolProjection,
): Promise<{
  active: McpClient[];
  failed: string[];
  disconnect: () => Promise<void>;
}> => {
  requireEmptyProviderHostMcpNames('strands_mcp', mcpNames);
  const active: McpClient[] = [];
  const failed: string[] = [];

  for (const name of mcpNames) {
    const config = registry.find(c => c.name === name);
    if (!config) { failed.push(name); continue; }
    const mcpProjection = runtimeMcpProjectionFor(toolProjection, config.name);
    if (mcpProjection?.status !== undefined && mcpProjection.status !== 'enabled') {
      failed.push(name);
      continue;
    }

    try {
      let client: McpClient;

      if (config.transport === 'stdio') {
        const transport = new StdioClientTransport({
          command: config.command,
          args: config.args ?? [],
          env: {
            ...(config.env ?? {}),
            ...runtimeFilesystemSandboxEnvironment(sandbox),
            ...runtimeToolProjectionEnvironment(toolProjection),
          },
          ...(sandbox?.execution.cwd ? { cwd: sandbox.execution.cwd } : {}),
        });
        client = new McpClient({ transport });
      } else {
        const transport = new StreamableHTTPClientTransport(new URL(config.url));
        client = new McpClient({ transport });
      }

      await client.connect();
      active.push(client);
    } catch {
      failed.push(name);
    }
  }

  return {
    active,
    failed,
    disconnect: async () => {
      await Promise.allSettled(active.map(c => c.disconnect()));
    },
  };
};
