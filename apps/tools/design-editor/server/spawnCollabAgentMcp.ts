import path from 'node:path';
import { access } from 'node:fs/promises';
import { spawn } from 'node:child_process';

let buildPromise: Promise<void> | null = null;

export async function ensureCollabAgentMcpServerBuilt(repoRoot: string) {
  const serverEntry = collabAgentMcpServerEntry(repoRoot);
  try {
    await access(serverEntry);
    return;
  } catch {
    buildPromise ??= buildCollabAgentMcp(repoRoot).finally(() => {
      buildPromise = null;
    });
    await buildPromise;
  }
}

export function createCollabAgentMcpServerParams(repoRoot: string) {
  return {
    command: 'node',
    args: [collabAgentMcpServerEntry(repoRoot)],
    cwd: repoRoot,
    env: {
      ...process.env,
      COLLAB_USER_ID: process.env.COLLAB_USER_ID || process.env.ACTIVE_USER_ID || 'test.collab',
      COLLAB_TEAM_ID: process.env.COLLAB_TEAM_ID || process.env.ACTIVE_TEAM_ID || 'product',
      COLLAB_PROJECT_ID:
        process.env.COLLAB_PROJECT_ID || process.env.ACTIVE_PROJECT_ID || 'global-launch',
      COLLAB_ROOT: process.env.COLLAB_ROOT || repoRoot,
      COLLAB_WORKSPACE_ROOTS: process.env.COLLAB_WORKSPACE_ROOTS || repoRoot,
      COLLAB_CHAT_API: process.env.COLLAB_CHAT_API || 'http://localhost:3001',
      COLLAB_WEB_URL: process.env.COLLAB_WEB_URL || 'http://localhost:5173',
    },
  };
}

function collabAgentMcpServerEntry(repoRoot: string) {
  return path.join(repoRoot, 'apps/agent/collab-agent-mcp/dist/server.js');
}

function buildCollabAgentMcp(repoRoot: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn('npm', ['--prefix', 'apps/agent/collab-agent-mcp', 'run', 'build'], {
      cwd: repoRoot,
      env: process.env,
      stdio: 'ignore',
    });
    child.on('error', reject);
    child.on('close', code => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(
        new Error(`Failed to build collab agent MCP server. npm exited with ${code ?? 'unknown'}.`),
      );
    });
  });
}
