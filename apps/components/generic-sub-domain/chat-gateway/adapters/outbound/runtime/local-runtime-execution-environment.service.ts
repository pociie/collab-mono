import { Injectable } from '@nestjs/common';
import { mkdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import type { RuntimeFilesystemSandboxPolicy } from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type { ExecutionSurface } from '../../../application/ports/outbound/runtime/agent-runtime-driver.js';
import type {
  RuntimeExecutionEnvironment,
  RuntimeFilesystemSandboxRequest,
} from '../../../application/ports/outbound/runtime/runtime-execution-environment.js';

export interface LocalRuntimeExecutionEnvironmentConfig {
  readonly executionSurface?: () => string | undefined;
  readonly executionDriver?: () => string | undefined;
  readonly collabRoot?: () => string | undefined;
  readonly cwd?: () => string;
  readonly codexCliEnabled?: () => string | undefined;
  readonly codexHome?: () => string | undefined;
  readonly homeDirectory?: () => string;
  readonly ensureDirectory?: (path: string) => void;
  readonly isDirectory?: (path: string) => boolean;
}

const DEFAULT_BLOCKED_PATTERNS = [
  '**/.env',
  '**/.env.*',
  '**/secrets/**',
  '**/.ssh/**',
  '**/*token*',
];

const DEFAULT_ALLOWED_EXECUTABLES = [
  'claude',
  'codex',
  'ollama',
  'curl',
  'wget',
  'git',
  'gh',
  'node',
  'npm',
  'npx',
  'pnpm',
  'yarn',
];

function supportedExecutionSurface(value: string | undefined): ExecutionSurface | undefined {
  if (value === 'local_cli' || value === 'openai_agents_sdk' || value === 'strands_agents_sdk')
    return value;
  return undefined;
}

@Injectable()
export class LocalRuntimeExecutionEnvironmentService implements RuntimeExecutionEnvironment {
  constructor(private readonly config: LocalRuntimeExecutionEnvironmentConfig = {}) {}

  configuredSurface(): ExecutionSurface | undefined {
    return supportedExecutionSurface(
      this.config.executionSurface?.() ?? process.env.COLLAB_AGENT_EXECUTION_SURFACE,
    );
  }

  usesUnifiedRuntimeDriver(): boolean {
    return (
      (this.config.executionDriver?.() ?? process.env.COLLAB_AGENT_EXECUTION_DRIVER) !== 'legacy'
    );
  }

  filesystemSandboxFor(request: RuntimeFilesystemSandboxRequest): RuntimeFilesystemSandboxPolicy {
    const workspaceRoot = request.workspacePath ? resolve(request.workspacePath) : undefined;
    const collabRoot =
      this.config.collabRoot?.() ?? process.env.COLLAB_ROOT ?? this.config.cwd?.() ?? process.cwd();
    const artifactRoot = resolve(collabRoot, '.collab', 'artifacts');
    const runtimeRoot = workspaceRoot
      ? resolve(workspaceRoot, '.collab', 'runtime')
      : resolve(collabRoot, '.collab', 'runtime');
    const sessionRoot = workspaceRoot
      ? resolve(workspaceRoot, '.collab', 'memory')
      : resolve(collabRoot, '.collab', 'memory');
    const tempRoot = resolve(runtimeRoot, 'tmp');
    const serverOwnedRuntimeRoots = workspaceRoot
      ? []
      : [artifactRoot, sessionRoot, runtimeRoot, tempRoot];
    for (const root of serverOwnedRuntimeRoots) {
      (this.config.ensureDirectory ?? ensureDirectory)(root);
    }
    const codexHome = this.codexHome();
    const approvedRoots = [
      ...new Set(
        (request.toolPolicy.approvedRoots ?? [])
          .map(root => root.trim())
          .filter(Boolean)
          .map(root => resolve(root)),
      ),
    ].filter(root => root !== codexHome);
    const contentReadRoots =
      request.toolPolicy.fileRead === 'disabled'
        ? []
        : [workspaceRoot, artifactRoot, sessionRoot, ...approvedRoots];
    const readRoots = [
      ...new Set(
        [...contentReadRoots, tempRoot, codexHome].filter((root): root is string => Boolean(root)),
      ),
    ];
    const writeRoots =
      request.toolPolicy.workspaceEdit === 'allowed'
        ? [workspaceRoot, sessionRoot, runtimeRoot, tempRoot].filter((root): root is string =>
            Boolean(root),
          )
        : [sessionRoot, runtimeRoot, tempRoot];

    return {
      kind: 'runtime-filesystem-sandbox',
      mode:
        request.toolPolicy.workspaceEdit === 'allowed'
          ? 'workspace_write'
          : request.toolPolicy.workspaceEdit === 'proposalOnly'
            ? 'proposal_only'
            : 'read_only',
      workspaceRoot,
      artifactRoot,
      sessionRoot,
      tempRoot,
      readRoots,
      writeRoots,
      mounts: [
        ...(workspaceRoot
          ? [
              {
                id: 'workspace',
                kind: 'workspace' as const,
                root: workspaceRoot,
                access:
                  request.toolPolicy.workspaceEdit === 'allowed'
                    ? ('agent_write' as const)
                    : ('read_only' as const),
                description: 'User workspace root.',
              },
            ]
          : []),
        ...approvedRoots.map((root, index) => ({
          id: `approved-${index + 1}`,
          kind: 'approved_root' as const,
          root,
          access: 'read_only' as const,
          description: 'Approved read root from runtime tool policy.',
        })),
        ...(codexHome
          ? [
              {
                id: 'codex-home',
                kind: 'approved_root' as const,
                root: codexHome,
                access: 'read_only' as const,
                description: 'Codex CLI home mounted read-only.',
              },
            ]
          : []),
        {
          id: 'artifact',
          kind: 'artifact',
          root: artifactRoot,
          access: 'runtime_write',
          description: 'Collab runtime artifact root.',
        },
        {
          id: 'session',
          kind: 'session',
          root: sessionRoot,
          access: 'runtime_write',
          description: 'Session recall and handoff artifact root.',
        },
        {
          id: 'temp',
          kind: 'temp',
          root: tempRoot,
          access: 'ephemeral_write',
          description: 'Temporary runtime scratch space.',
        },
      ],
      blockedPatterns: request.toolPolicy.blockedPatterns ?? DEFAULT_BLOCKED_PATTERNS,
      allowSymlink: false,
      maxReadBytes: 200_000,
      maxWriteBytes: 1_000_000,
      execution: {
        surface: request.executionSurface ?? this.configuredSurface() ?? 'workflow_ai_client',
        cwd: workspaceRoot ?? tempRoot,
        allowedExecutables: DEFAULT_ALLOWED_EXECUTABLES,
        inheritEnvironment: true,
        providerNativeTools:
          request.toolPolicy.providerNativeTools === 'allowed' ? 'allowed' : 'disabled',
      },
    };
  }

  private codexHome(): string | undefined {
    const enabled = this.config.codexCliEnabled?.() ?? process.env.COLLAB_CODEX_CLI_ENABLED;
    if (enabled !== '1') return undefined;
    const configured = (this.config.codexHome?.() ?? process.env.CODEX_HOME)?.trim();
    const candidate = configured || resolve(this.config.homeDirectory?.() ?? homedir(), '.codex');
    if (!candidate) return undefined;
    const root = resolve(candidate);
    return (this.config.isDirectory ?? isDirectory)(root) ? root : undefined;
  }
}

function ensureDirectory(path: string): void {
  mkdirSync(path, { recursive: true });
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}
