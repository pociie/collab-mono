import { describe, expect, it } from 'vitest';
import {
  decideSandboxRead,
  decideSandboxWrite,
  resolveRuntimeFilesystemSandboxPolicy,
  RuntimeFilesystemSandbox,
  RuntimeFilesystemMountInventory,
  RuntimeFilesystemSandboxPolicyResolver,
  SandboxPathAccess,
  runtimeFilesystemMountForPath,
  runtimeFilesystemSandboxInstructions,
  sandboxAllowsExecutable,
} from '../application/runtime-filesystem-sandbox.js';

describe('runtime filesystem sandbox', () => {
  const resolver = new RuntimeFilesystemSandboxPolicyResolver();

  it('uses a sandbox object as the policy decision boundary', () => {
    const sandbox = RuntimeFilesystemSandbox.resolve(
      {
        workspaceRoot: '/workspace/project',
        toolPolicy: {
          workspaceEdit: 'allowed',
          approvedRoots: ['/workspace/project'],
          blockedPatterns: ['**/.env'],
        },
        surface: 'local_cli',
      },
      resolver,
    );

    expect(sandbox.snapshot().mode).toBe('workspace_write');
    expect(sandbox.decideRead('/workspace/project/src/index.ts')).toMatchObject({
      decision: 'allow',
      root: '/workspace/project',
    });
    expect(sandbox.decideWrite('/workspace/project/.env')).toMatchObject({
      decision: 'block',
      labels: ['sandbox:path_blocked_pattern', 'pattern:**/.env'],
    });
    expect(sandbox.allowsExecutable('/opt/homebrew/bin/codex')).toBe(true);
    expect(sandbox.environment().COLLAB_RUNTIME_SANDBOX_MODE).toBe('workspace_write');
  });

  it('keeps sandbox policy snapshots isolated from caller mutation', () => {
    const sandbox = RuntimeFilesystemSandbox.resolve(
      {
        workspaceRoot: '/workspace/project',
        artifactRoot: '/workspace/project/.collab/artifacts',
        toolPolicy: {
          workspaceEdit: 'allowed',
          approvedRoots: ['/workspace/project'],
          blockedPatterns: ['**/.env'],
        },
        surface: 'local_cli',
      },
      resolver,
    );

    const first = sandbox.snapshot();
    (first.readRoots as string[]).push('/mutated/read-root');
    (first.writeRoots as string[]).push('/mutated/write-root');
    (first.blockedPatterns as string[]).push('**/mutated/**');
    (first.mounts as Array<(typeof first.mounts)[number]>).push({
      id: 'temp:mutated',
      kind: 'temp',
      root: '/mutated/mount',
      access: 'ephemeral_write',
      description: 'mutated mount',
    });
    (first.execution.allowedExecutables as string[]).push('mutated-agent');

    const second = sandbox.snapshot();
    expect(second.readRoots).not.toContain('/mutated/read-root');
    expect(second.writeRoots).not.toContain('/mutated/write-root');
    expect(second.blockedPatterns).toEqual(['**/.env']);
    expect(second.mounts).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ root: '/mutated/mount' })]),
    );
    expect(second.execution.allowedExecutables).not.toContain('mutated-agent');
  });

  it('materializes workspace scope as the default read boundary', () => {
    const sandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        workspaceRoot: '/workspace/project',
        toolPolicy: {
          fileRead: 'workspaceOnly',
          workspaceEdit: 'proposalOnly',
          approvedRoots: ['/workspace/project'],
        },
        surface: 'local_cli',
      },
      resolver,
    );

    expect(sandbox.readRoots).toContain('/workspace/project');
    expect(decideSandboxRead(sandbox, '/workspace/project/src/index.ts')).toMatchObject({
      decision: 'allow',
      root: '/workspace/project',
    });
    expect(decideSandboxRead(sandbox, '/workspace/other/src/index.ts')).toMatchObject({
      decision: 'block',
      labels: ['sandbox:path_outside_read_roots'],
    });
  });

  it('does not invent a workspace root for workspaceless execution', () => {
    const sandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        artifactRoot: '/runtime/artifacts',
        tempRoot: '/runtime/tmp',
        toolPolicy: { approvedRoots: ['/runtime/reference'] },
        surface: 'local_cli',
      },
      resolver,
    );

    expect(sandbox.workspaceRoot).toBeUndefined();
    expect(sandbox.execution.cwd).toBe('/runtime/tmp');
    expect(sandbox.readRoots).toEqual([
      '/runtime/reference',
      '/runtime/artifacts',
      '/runtime/tmp',
    ]);
    expect(sandbox.mounts).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: 'workspace' })]),
    );
  });

  it('blocks sensitive patterns inside an otherwise approved root', () => {
    const sandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        workspaceRoot: '/workspace/project',
        toolPolicy: {
          approvedRoots: ['/workspace/project'],
          blockedPatterns: ['**/.env', '**/secrets/**'],
        },
      },
      resolver,
    );

    expect(decideSandboxRead(sandbox, '/workspace/project/.env')).toMatchObject({
      decision: 'block',
    });
    expect(decideSandboxRead(sandbox, '/workspace/project/config/secrets/token.txt')).toMatchObject(
      {
        decision: 'block',
      },
    );
  });

  it('keeps writes proposal-only until workspace edit is explicitly allowed', () => {
    const proposalSandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        workspaceRoot: '/workspace/project',
        toolPolicy: {
          workspaceEdit: 'proposalOnly',
          approvedRoots: ['/workspace/project'],
        },
      },
      resolver,
    );
    expect(decideSandboxWrite(proposalSandbox, '/workspace/project/src/index.ts')).toMatchObject({
      decision: 'block',
    });

    const writeSandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        workspaceRoot: '/workspace/project',
        toolPolicy: {
          workspaceEdit: 'allowed',
          approvedRoots: ['/workspace/project'],
        },
      },
      resolver,
    );
    expect(decideSandboxWrite(writeSandbox, '/workspace/project/src/index.ts')).toMatchObject({
      decision: 'allow',
      root: '/workspace/project',
    });
  });

  it('allows only known local execution surfaces by command name', () => {
    const sandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        workspaceRoot: '/workspace/project',
        toolPolicy: { approvedRoots: ['/workspace/project'] },
      },
      resolver,
    );

    expect(sandboxAllowsExecutable(sandbox, '/opt/homebrew/bin/codex')).toBe(true);
    expect(sandboxAllowsExecutable(sandbox, '/tmp/unknown-agent')).toBe(false);
  });

  it('materializes workspace, artifact, session, and temp as distinct runtime mounts', () => {
    const sandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        workspaceRoot: '/workspace/project',
        artifactRoot: '/workspace/project/.collab/artifacts',
        sessionRoot: '/workspace/project/.collab/memory',
        tempRoot: '/workspace/project/.collab/runtime/tmp',
        toolPolicy: {
          workspaceEdit: 'allowed',
          approvedRoots: ['/workspace/project'],
          providerNativeTools: 'allowed',
        },
        surface: 'openai_agents_sdk',
      },
      resolver,
    );

    expect(sandbox.execution.providerNativeTools).toBe('allowed');
    expect(sandbox.mounts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'workspace',
          access: 'agent_write',
          root: '/workspace/project',
        }),
        expect.objectContaining({
          kind: 'artifact',
          access: 'read_only',
          root: '/workspace/project/.collab/artifacts',
        }),
        expect.objectContaining({
          kind: 'session',
          access: 'runtime_write',
          root: '/workspace/project/.collab/memory',
        }),
        expect.objectContaining({
          kind: 'temp',
          access: 'ephemeral_write',
          root: '/workspace/project/.collab/runtime/tmp',
        }),
      ]),
    );
    expect(sandbox.readRoots).toContain('/workspace/project/.collab/runtime/tmp');
    expect(sandbox.writeRoots).toEqual(['/workspace/project']);
    expect(
      runtimeFilesystemMountForPath(sandbox, '/workspace/project/.collab/memory/handoff.json'),
    ).toMatchObject({
      kind: 'session',
    });
  });

  it('describes provider-native SDK tools as mount-bound rather than disabled', () => {
    const sandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        workspaceRoot: '/workspace/project',
        artifactRoot: '/workspace/project/.collab/artifacts',
        sessionRoot: '/workspace/project/.collab/memory',
        toolPolicy: {
          approvedRoots: ['/workspace/project'],
          providerNativeTools: 'allowed',
        },
      },
      resolver,
    );

    const instructions = runtimeFilesystemSandboxInstructions(sandbox);

    expect(instructions).toContain('Provider-native tools: allowed');
    expect(instructions).toContain(
      'When provider-native SDK file, patch, or shell tools are available',
    );
    expect(instructions).not.toContain('Do not request provider-native file tools');
  });

  it('represents missing sandbox policy as an empty mount inventory', () => {
    expect(RuntimeFilesystemMountInventory.fromPolicy().empty()).toBe(true);
    expect(RuntimeFilesystemMountInventory.fromPolicy().mounts()).toEqual([]);
    expect(RuntimeFilesystemMountInventory.fromPolicy().environmentValue()).toBe('[]');

    const sandbox = resolveRuntimeFilesystemSandboxPolicy(
      {
        workspaceRoot: '/workspace/project',
        artifactRoot: '/workspace/project/.collab/artifacts',
        toolPolicy: {
          approvedRoots: ['/workspace/project'],
        },
      },
      resolver,
    );
    const inventory = RuntimeFilesystemMountInventory.fromPolicy(sandbox);
    const firstRead = inventory.mounts();
    (firstRead as Array<(typeof firstRead)[number]>).push({
      id: 'temp:mutated',
      kind: 'temp',
      root: '/tmp/mutated',
      access: 'ephemeral_write',
      description: 'mutated read',
    });

    expect(inventory.empty()).toBe(false);
    expect(inventory.mounts()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'workspace', root: '/workspace/project' }),
        expect.objectContaining({ kind: 'artifact', root: '/workspace/project/.collab/artifacts' }),
      ]),
    );
    expect(inventory.mounts()).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ root: '/tmp/mutated' })]),
    );
    expect(JSON.parse(inventory.environmentValue())).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'workspace', root: '/workspace/project' }),
        expect.objectContaining({ kind: 'artifact', root: '/workspace/project/.collab/artifacts' }),
      ]),
    );
  });

  it('describes path access decisions without exposing mutable decision internals', () => {
    const allowed = SandboxPathAccess.from({
      decision: 'allow',
      root: '/workspace/project',
      target: '/workspace/project/src/index.ts',
    });

    expect(allowed.allowed()).toBe(true);
    expect(allowed.blocked()).toBe(false);
    expect(allowed.root()).toBe('/workspace/project');
    expect(allowed.target()).toBe('/workspace/project/src/index.ts');
    expect(allowed.reason()).toBeUndefined();
    expect(allowed.labels()).toEqual([]);

    const blockedSource = {
      decision: 'block' as const,
      target: '/workspace/project/.env',
      reason: 'path matches blocked pattern: **/.env',
      labels: ['sandbox:path_blocked_pattern'],
    };
    const blocked = SandboxPathAccess.from(blockedSource);
    blockedSource.labels.push('source-mutated');

    const labels = blocked.labels() as string[];
    labels.push('read-mutated');

    expect(blocked.allowed()).toBe(false);
    expect(blocked.blocked()).toBe(true);
    expect(blocked.target()).toBe('/workspace/project/.env');
    expect(blocked.root()).toBeUndefined();
    expect(blocked.reason()).toBe('path matches blocked pattern: **/.env');
    expect(blocked.labels()).toEqual(['sandbox:path_blocked_pattern']);
    expect(blocked.snapshot()).toEqual({
      decision: 'block',
      target: '/workspace/project/.env',
      reason: 'path matches blocked pattern: **/.env',
      labels: ['sandbox:path_blocked_pattern'],
    });
  });
});
