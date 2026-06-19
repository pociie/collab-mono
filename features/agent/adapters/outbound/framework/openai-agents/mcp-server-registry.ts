import { MCPServerStdio, MCPServerStreamableHttp } from '@openai/agents';
import type { AgentMcp } from '../../../../domain/index.js';
import type { MCPServerConfig } from './types.js';

export const resolveMcpServers = async (
  mcpNames: AgentMcp[],
  registry: MCPServerConfig[],
): Promise<{
  active: (MCPServerStdio | MCPServerStreamableHttp)[];
  failed: string[];
  close: () => Promise<void>;
}> => {
  const active: (MCPServerStdio | MCPServerStreamableHttp)[] = [];
  const failed: string[] = [];

  for (const name of mcpNames) {
    const config = registry.find(c => c.name === name);
    if (!config) { failed.push(name); continue; }

    try {
      let server: MCPServerStdio | MCPServerStreamableHttp;

      if (config.transport === 'stdio') {
        server = new MCPServerStdio({
          name: config.name,
          command: config.command,
          args: config.args,
          ...(config.env ? { env: config.env } : {}),
        });
      } else {
        server = new MCPServerStreamableHttp({
          name: config.name,
          url: config.url,
          ...(config.headers ? { requestInit: { headers: config.headers } } : {}),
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
