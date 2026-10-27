import { describe, expect, it, vi } from 'vitest';
import { LocalRuntimeExecutionEnvironmentService } from './local-runtime-execution-environment.service.js';

describe('LocalRuntimeExecutionEnvironmentService', () => {
  it('accepts only supported execution surfaces from configuration', () => {
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionSurface: () => 'local_cli',
      }).configuredSurface(),
    ).toBe('local_cli');
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionSurface: () => 'openai_agents_sdk',
      }).configuredSurface(),
    ).toBe('openai_agents_sdk');
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionSurface: () => 'strands_agents_sdk',
      }).configuredSurface(),
    ).toBe('strands_agents_sdk');
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionSurface: () => 'unknown',
      }).configuredSurface(),
    ).toBeUndefined();
  });

  it('uses the unified runtime driver unless legacy is configured explicitly', () => {
    expect(new LocalRuntimeExecutionEnvironmentService().usesUnifiedRuntimeDriver()).toBe(true);
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionDriver: () => 'unified',
      }).usesUnifiedRuntimeDriver(),
    ).toBe(true);
    expect(
      new LocalRuntimeExecutionEnvironmentService({
        executionDriver: () => 'legacy',
      }).usesUnifiedRuntimeDriver(),
    ).toBe(false);
  });

  it('builds runtime filesystem sandbox roots from workspace and collab root', () => {
    const ensureDirectory = vi.fn();
    const sandbox = new LocalRuntimeExecutionEnvironmentService({
      collabRoot: () => '/collab/root',
      ensureDirectory,
    }).filesystemSandboxFor({
      workspacePath: '/workspace/project',
      executionSurface: 'openai_agents_sdk',
      toolPolicy: {
        workspaceEdit: 'allowed',
        approvedRoots: ['/workspace/project'],
        providerNativeTools: 'allowed',
      },
    });

    expect(sandbox.execution.surface).toBe('openai_agents_sdk');
    expect(ensureDirectory).not.toHaveBeenCalled();
    expect(sandbox.mounts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'workspace', root: '/workspace/project' }),
        expect.objectContaining({ kind: 'artifact', root: '/collab/root/.collab/artifacts' }),
        expect.objectContaining({ kind: 'session', root: '/workspace/project/.collab/memory' }),
        expect.objectContaining({ kind: 'temp', root: '/workspace/project/.collab/runtime/tmp' }),
      ]),
    );
  });

  it('uses a server-owned temporary cwd without a workspace and includes it as a read root', () => {
    const ensureDirectory = vi.fn();
    const sandbox = new LocalRuntimeExecutionEnvironmentService({
      collabRoot: () => '/collab/root',
      ensureDirectory,
    }).filesystemSandboxFor({
      toolPolicy: {
        workspaceEdit: 'disabled',
        fileRead: 'disabled',
        providerNativeTools: 'disabled',
      },
    });

    expect(sandbox.execution.cwd).toBe('/collab/root/.collab/runtime/tmp');
    expect(sandbox.readRoots).toContain('/collab/root/.collab/runtime/tmp');
    expect(ensureDirectory).toHaveBeenCalledWith('/collab/root/.collab/runtime/tmp');
  });

  it('mounts an existing Codex home read-only only when Codex CLI is enabled', () => {
    const sandbox = new LocalRuntimeExecutionEnvironmentService({
      collabRoot: () => '/collab/root',
      codexCliEnabled: () => '1',
      codexHome: () => '/runtime/codex-home',
      isDirectory: path => path === '/runtime/codex-home',
      ensureDirectory: vi.fn(),
    }).filesystemSandboxFor({
      toolPolicy: {
        workspaceEdit: 'disabled',
        fileRead: 'disabled',
        providerNativeTools: 'disabled',
      },
    });

    expect(sandbox.execution.cwd).toBe('/collab/root/.collab/runtime/tmp');
    expect(sandbox.readRoots).toContain('/runtime/codex-home');
    expect(sandbox.mounts).toContainEqual({
      id: 'codex-home',
      kind: 'approved_root',
      root: '/runtime/codex-home',
      access: 'read_only',
      description: 'Codex CLI home mounted read-only.',
    });
  });

  it('does not mount a missing Codex home', () => {
    const sandbox = new LocalRuntimeExecutionEnvironmentService({
      collabRoot: () => '/collab/root',
      codexCliEnabled: () => '1',
      codexHome: () => '/runtime/missing-codex-home',
      isDirectory: () => false,
      ensureDirectory: vi.fn(),
    }).filesystemSandboxFor({
      toolPolicy: {
        workspaceEdit: 'disabled',
        fileRead: 'disabled',
        providerNativeTools: 'disabled',
      },
    });

    expect(sandbox.readRoots).not.toContain('/runtime/missing-codex-home');
    expect(sandbox.mounts).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'codex-home' })]),
    );
  });

  it('uses the standard user Codex directory when CODEX_HOME is not configured', () => {
    const sandbox = new LocalRuntimeExecutionEnvironmentService({
      collabRoot: () => '/collab/root',
      codexCliEnabled: () => '1',
      codexHome: () => undefined,
      homeDirectory: () => '/runtime/user-home',
      isDirectory: path => path === '/runtime/user-home/.codex',
      ensureDirectory: vi.fn(),
    }).filesystemSandboxFor({
      toolPolicy: {
        workspaceEdit: 'disabled',
        fileRead: 'disabled',
        providerNativeTools: 'disabled',
      },
    });

    expect(sandbox.readRoots).toContain('/runtime/user-home/.codex');
    expect(sandbox.mounts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'codex-home',
          root: '/runtime/user-home/.codex',
          access: 'read_only',
        }),
      ]),
    );
    expect(sandbox.execution.cwd).toBe('/collab/root/.collab/runtime/tmp');
  });
});
