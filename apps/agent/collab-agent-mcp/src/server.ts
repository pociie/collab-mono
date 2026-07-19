import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadEnv } from './context/env.js';
import { createCollabClients } from './clients/collab-clients.js';
import { createRuntimeContext } from './context/runtime-context.js';
import { registerWorkspaceTools } from './tools/workspace-tools.js';
import { registerDocumentTools } from './tools/document-tools.js';
import { registerDashboardTools } from './tools/dashboard-tools.js';
import { registerPresetTools } from './tools/preset-tools.js';
import { registerChatTools } from './tools/chat-tools.js';
import { registerDesignEditorTools } from './tools/design-editor-tools.js';
import { registerDesignToolingTools } from './tools/design-tooling-tools.js';

export function createCollabAgentMcpServer() {
  const env = loadEnv();
  const clients = createCollabClients(env);
  const context = createRuntimeContext(env, clients);

  const server = new McpServer({
    name: 'collab-agent',
    version: '0.1.0',
  });

  registerWorkspaceTools(server, context);
  registerDocumentTools(server, context);
  registerDashboardTools(server, context);
  registerPresetTools(server, context);
  registerChatTools(server, context);
  registerDesignToolingTools(server, context);
  registerDesignEditorTools(server, context);

  return server;
}

async function main() {
  const server = createCollabAgentMcpServer();
  await server.connect(new StdioServerTransport());
}

main().catch(error => {
  console.error('[collab-agent-mcp] fatal:', error);
  process.exit(1);
});
