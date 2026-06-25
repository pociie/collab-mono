#!/usr/bin/env node
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

function parseArgs(argv) {
  const args = {
    mode: 'dry-run',
    content: 'docs/ 안에 간단한 예제 프로그램과 설명 문서를 작성해줘.',
    providerId: 'claude',
    model: 'claude-sonnet-4-6',
    reasoningEffort: 'medium',
    timeoutMs: 60_000,
    stopOnApproval: true,
    workspacePath: process.env.COLLAB_ROOT || process.cwd(),
  };

  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key.startsWith('--')) continue;
    if (key === '--prompt') {
      args.mode = 'prompt';
      continue;
    }
    if (key === '--dry-run') {
      args.mode = 'dry-run';
      continue;
    }
    if (key === '--reject') {
      args.mode = 'reject';
      args.approved = false;
      continue;
    }
    if (key === '--approve') {
      args.mode = 'approve';
      args.approved = true;
      continue;
    }
    if (value === undefined || value.startsWith('--')) continue;
    if (key === '--content') args.content = value;
    if (key === '--provider') args.providerId = value;
    if (key === '--model') args.model = value;
    if (key === '--reasoning') args.reasoningEffort = value;
    if (key === '--timeout') args.timeoutMs = Number(value);
    if (key === '--workspace') args.workspacePath = value;
    if (key === '--approval-id') args.approvalId = value;
    index += 1;
  }

  return args;
}

function envForMcp() {
  return {
    ...process.env,
    COLLAB_USER_ID: process.env.COLLAB_USER_ID || process.env.ACTIVE_USER_ID || 'test.collab',
    COLLAB_TEAM_ID: process.env.COLLAB_TEAM_ID || 'product',
    COLLAB_PROJECT_ID: process.env.COLLAB_PROJECT_ID || 'global-launch',
    COLLAB_ROOT: process.env.COLLAB_ROOT || process.cwd(),
    COLLAB_WORKSPACE_ROOTS: process.env.COLLAB_WORKSPACE_ROOTS || process.cwd(),
    COLLAB_CHAT_API: process.env.COLLAB_CHAT_API || 'http://127.0.0.1:3001',
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const transport = new StdioClientTransport({
    command: 'node',
    args: ['artifacts/mcp/collab-agent-mcp/dist/server.js'],
    env: envForMcp(),
  });
  const client = new Client({ name: 'collab-chat-smoke', version: '0.1.0' });
  await client.connect(transport);

  try {
    const common = {
      content: args.content,
      providerId: args.providerId,
      model: args.model,
      reasoningEffort: args.reasoningEffort,
      workspacePath: args.workspacePath,
      timeoutMs: args.timeoutMs,
    };
    let result;
    if (args.mode === 'dry-run') {
      result = await client.callTool(
        { name: 'chat.promptDryRun', arguments: common },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
    } else if (args.mode === 'prompt') {
      result = await client.callTool(
        { name: 'chat.prompt', arguments: { ...common, stopOnApproval: args.stopOnApproval } },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
    } else {
      if (!args.approvalId) {
        throw new Error('--approval-id is required for --approve or --reject.');
      }
      result = await client.callTool(
        {
          name: 'chat.resolveApproval',
          arguments: {
            approvalId: args.approvalId,
            approved: Boolean(args.approved),
            timeoutMs: args.timeoutMs,
          },
        },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
    }
    console.log(result.content?.[0]?.text ?? JSON.stringify(result, null, 2));
  } finally {
    await client.close();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.stack : error);
  process.exit(1);
});
