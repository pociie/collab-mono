import { McpClient } from '@strands-agents/sdk';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { AgentMcp } from '../../../../domain/index.js';
import type { MCPServerConfig } from '../openai-agents/types.js';

// AgentMcp[] + MCPServerConfig[] → McpClient[] (Strands tools 배열에 직접 전달)
export const resolveMcpClients = async (
  mcpNames: AgentMcp[],
  registry: MCPServerConfig[],
): Promise<{
  active: McpClient[];
  failed: string[];
  disconnect: () => Promise<void>;
}> => {
  const active: McpClient[] = [];
  const failed: string[] = [];

  for (const name of mcpNames) {
    const config = registry.find(c => c.name === name);
    if (!config) { failed.push(name); continue; }

    try {
      let client: McpClient;

      if (config.transport === 'stdio') {
        const transport = new StdioClientTransport({
          command: config.command,
          args: config.args ?? [],
          ...(config.env ? { env: config.env } : {}),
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
