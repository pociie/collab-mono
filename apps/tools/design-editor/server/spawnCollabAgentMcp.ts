import path from 'node:path';
import { access, readdir, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolveDesignEditorChatApi } from './chatApiConfig';

let buildPromise: Promise<void> | null = null;

export async function ensureCollabAgentMcpServerBuilt(repoRoot: string) {
  const serverEntry = collabAgentMcpServerEntry(repoRoot);
  try {
    await access(serverEntry);
    if (await isCollabAgentMcpServerBuildCurrent(repoRoot, serverEntry)) return;
  } catch {
    // Fall through to a single shared build below. A missing output and a stale
    // output have the same runtime requirement: the MCP child must match the
    // Design Editor source that started this Vite process.
  }
  buildPromise ??= buildCollabAgentMcp(repoRoot).finally(() => {
    buildPromise = null;
  });
  await buildPromise;
}

/**
 * The Design Editor runs the MCP server from its compiled entry. During local
 * development that entry can exist while its TypeScript inputs have changed;
 * reusing it would silently exercise an older tool schema or adapter.
 */
export async function isCollabAgentMcpServerBuildCurrent(
  repoRoot: string,
  serverEntry = collabAgentMcpServerEntry(repoRoot),
): Promise<boolean> {
  const packageRoot = path.join(repoRoot, 'apps/agent/collab-agent-mcp');
  try {
    const [serverStats, sourceMtime, packageMtime, tsconfigMtime] = await Promise.all([
      stat(serverEntry),
      latestModificationTime(path.join(packageRoot, 'src')),
      modificationTime(path.join(packageRoot, 'package.json')),
      modificationTime(path.join(packageRoot, 'tsconfig.json')),
    ]);
    return serverStats.mtimeMs >= Math.max(sourceMtime, packageMtime, tsconfigMtime);
  } catch {
    return false;
  }
}

export function createCollabAgentMcpServerParams(
  repoRoot: string,
  options: {
    baseEnvironment?: NodeJS.ProcessEnv;
    launchEnvironment?: DesignEditorMcpLaunchEnvironment;
    isolatedHome?: string;
    sessionIdentity?: DesignEditorMcpSessionIdentity;
  } = {},
) {
  const environment = options.baseEnvironment ?? process.env;
  const env = allowedMcpChildEnvironment(environment);
  return {
    command: process.execPath,
    args: [collabAgentMcpServerEntry(repoRoot)],
    cwd: repoRoot,
    env: {
      ...env,
      ...normalizeLaunchEnvironment(options.launchEnvironment),
      ...(options.isolatedHome ? { HOME: options.isolatedHome } : {}),
      COLLAB_USER_ID:
        options.sessionIdentity?.userId ||
        environment.COLLAB_USER_ID ||
        environment.ACTIVE_USER_ID ||
        'test.collab',
      COLLAB_TEAM_ID:
        options.sessionIdentity?.teamId ||
        environment.COLLAB_TEAM_ID ||
        environment.ACTIVE_TEAM_ID ||
        'product',
      COLLAB_PROJECT_ID:
        options.sessionIdentity?.projectId ||
        environment.COLLAB_PROJECT_ID ||
        environment.ACTIVE_PROJECT_ID ||
        'global-launch',
      COLLAB_ROOT: environment.COLLAB_ROOT || repoRoot,
      COLLAB_WORKSPACE_ROOTS: environment.COLLAB_WORKSPACE_ROOTS || repoRoot,
      COLLAB_CHAT_API: resolveDesignEditorChatApi(environment),
      COLLAB_WEB_URL: environment.COLLAB_WEB_URL || 'http://localhost:5173',
    },
  };
}

export type DesignEditorMcpSessionIdentity = {
  userId: string;
  teamId?: string;
  projectId?: string;
};

const MCP_CHILD_PASSTHROUGH_KEYS = [
  'PATH',
  'LANG',
  'LC_ALL',
  'TMPDIR',
  'COLLAB_TEAM_API',
  'COLLAB_WORKSPACE_API',
  'COLLAB_CHAT_DRAFT_ENDPOINT',
  'COLLAB_DESIGN_EDITOR_AI_TIMEOUT_MS',
] as const;

export type DesignEditorMcpLaunchEnvironment = Partial<
  Record<
    | 'COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_MODEL'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_QUOTA'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA'
    | 'COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS'
    | 'COLLAB_DESIGN_EDITOR_AI_PROVIDER'
    | 'COLLAB_DESIGN_EDITOR_AI_MODEL'
    | 'OPENAI_API_KEY',
    string
  >
>;

const MCP_CHILD_LAUNCH_KEYS = [
  'COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER',
  'COLLAB_DESIGN_EDITOR_IMAGE_MODEL',
  'COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR',
  'COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR',
  'COLLAB_DESIGN_EDITOR_IMAGE_QUOTA',
  'COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER',
  'COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL',
  'COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR',
  'COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA',
  'COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS',
  'COLLAB_DESIGN_EDITOR_AI_PROVIDER',
  'COLLAB_DESIGN_EDITOR_AI_MODEL',
  'OPENAI_API_KEY',
] as const satisfies readonly (keyof DesignEditorMcpLaunchEnvironment)[];

function allowedMcpChildEnvironment(environment: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const allowed: NodeJS.ProcessEnv = {};
  for (const key of MCP_CHILD_PASSTHROUGH_KEYS) {
    const value = environment[key];
    if (value !== undefined) allowed[key] = value;
  }
  return allowed;
}

function normalizeLaunchEnvironment(
  environment: DesignEditorMcpLaunchEnvironment | undefined,
): NodeJS.ProcessEnv {
  const launch: NodeJS.ProcessEnv = {};
  for (const key of MCP_CHILD_LAUNCH_KEYS) {
    const value = environment?.[key]?.trim();
    if (value) launch[key] = value;
  }
  return launch;
}

function collabAgentMcpServerEntry(repoRoot: string) {
  return path.join(repoRoot, 'apps/agent/collab-agent-mcp/dist/server.js');
}

async function modificationTime(filePath: string): Promise<number> {
  return (await stat(filePath)).mtimeMs;
}

async function latestModificationTime(directory: string): Promise<number> {
  const [directoryStats, entries] = await Promise.all([
    stat(directory),
    readdir(directory, { withFileTypes: true }),
  ]);
  const children = await Promise.all(
    entries.map(entry => {
      const childPath = path.join(directory, entry.name);
      return entry.isDirectory() ? latestModificationTime(childPath) : modificationTime(childPath);
    }),
  );
  // A directory's own timestamp changes when files are added or removed, but
  // does not describe whether an already-built TypeScript input was edited.
  // Child mtimes are therefore the relevant freshness signal once present.
  return children.length > 0 ? Math.max(...children) : directoryStats.mtimeMs;
}

function buildCollabAgentMcp(repoRoot: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn('npm', ['--prefix', 'apps/agent/collab-agent-mcp', 'run', 'build'], {
      cwd: repoRoot,
      env: buildEnvironment(process.env),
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

function buildEnvironment(environment: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const allowed: NodeJS.ProcessEnv = {};
  for (const key of ['PATH', 'HOME', 'LANG', 'LC_ALL', 'TMPDIR'] as const) {
    const value = environment[key];
    if (value !== undefined) allowed[key] = value;
  }
  return allowed;
}
