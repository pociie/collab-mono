import { describe, expect, it } from 'vitest';
import type { RuntimeFilesystemSandboxPolicy } from './prompt-run-runtime-snapshots.js';
import {
  CodexCredentialSandboxReconciliation,
  CodexCredentialSandboxReconciliationError,
} from './codex-credential-sandbox-reconciliation.js';

const preparedSandbox = (): RuntimeFilesystemSandboxPolicy => ({
  kind: 'runtime-filesystem-sandbox',
  mode: 'read_only',
  workspaceRoot: '/workspace/project',
  readRoots: ['/workspace/project'],
  writeRoots: ['/workspace/project/.collab/runtime'],
  mounts: [
    {
      id: 'workspace',
      kind: 'workspace',
      root: '/workspace/project',
      access: 'read_only',
      description: 'Prepared workspace.',
    },
  ],
  blockedPatterns: ['**/.env'],
  allowSymlink: false,
  maxReadBytes: 123,
  maxWriteBytes: 456,
  execution: {
    surface: 'local_cli',
    cwd: '/workspace/project',
    allowedExecutables: ['codex'],
    inheritEnvironment: false,
    providerNativeTools: 'disabled',
  },
});

const gatewaySandbox = (): RuntimeFilesystemSandboxPolicy => ({
  kind: 'runtime-filesystem-sandbox',
  mode: 'workspace_write',
  workspaceRoot: '/untrusted/workspace',
  readRoots: ['/untrusted/workspace', '/runtime/codex-home'],
  writeRoots: ['/untrusted/workspace'],
  mounts: [
    {
      id: 'workspace',
      kind: 'workspace',
      root: '/untrusted/workspace',
      access: 'agent_write',
      description: 'Must not be reconciled.',
    },
    {
      id: 'codex-home',
      kind: 'approved_root',
      root: '/runtime/codex-home',
      access: 'read_only',
      description: 'Codex CLI home mounted read-only.',
    },
  ],
  blockedPatterns: [],
  allowSymlink: true,
  maxReadBytes: 999,
  maxWriteBytes: 999,
  execution: {
    surface: 'local_cli',
    cwd: '/untrusted/workspace',
    allowedExecutables: ['anything'],
    inheritEnvironment: true,
    providerNativeTools: 'allowed',
  },
});

describe('CodexCredentialSandboxReconciliation', () => {
  it('adds only the exact read-only Codex credential root to the prepared sandbox', () => {
    const prepared = preparedSandbox();
    const reconciled = CodexCredentialSandboxReconciliation.reconcile({
      prepared,
      gateway: gatewaySandbox(),
    });

    expect(reconciled).toMatchObject({
      mode: 'read_only',
      workspaceRoot: '/workspace/project',
      writeRoots: ['/workspace/project/.collab/runtime'],
      blockedPatterns: ['**/.env'],
      allowSymlink: false,
      maxReadBytes: 123,
      maxWriteBytes: 456,
      execution: {
        cwd: '/workspace/project',
        allowedExecutables: ['codex'],
        inheritEnvironment: false,
        providerNativeTools: 'disabled',
      },
    });
    expect(reconciled.readRoots).toEqual(['/workspace/project', '/runtime/codex-home']);
    expect(reconciled.mounts).toEqual([
      prepared.mounts[0],
      {
        id: 'codex-home',
        kind: 'approved_root',
        root: '/runtime/codex-home',
        access: 'read_only',
        description: 'Codex CLI home mounted read-only.',
      },
    ]);
    expect(reconciled.mounts).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ root: '/untrusted/workspace' })]),
    );
  });

  it('returns the prepared owner unchanged when no Codex credential mount was approved', () => {
    const prepared = preparedSandbox();
    const gateway = gatewaySandbox();

    expect(
      CodexCredentialSandboxReconciliation.reconcile({
        prepared,
        gateway: {
          ...gateway,
          mounts: gateway.mounts.filter(mount => mount.id !== 'codex-home'),
        },
      }),
    ).toBe(prepared);
  });

  it.each([
    {
      reason: 'credential_mount_duplicate',
      mutate: (sandbox: RuntimeFilesystemSandboxPolicy) => ({
        ...sandbox,
        mounts: [...sandbox.mounts, sandbox.mounts[1]!],
      }),
    },
    {
      reason: 'credential_mount_invalid',
      mutate: (sandbox: RuntimeFilesystemSandboxPolicy) => ({
        ...sandbox,
        mounts: sandbox.mounts.map(mount =>
          mount.id === 'codex-home' ? { ...mount, access: 'agent_write' as const } : mount,
        ),
      }),
    },
    {
      reason: 'credential_root_mismatch',
      mutate: (sandbox: RuntimeFilesystemSandboxPolicy) => ({
        ...sandbox,
        readRoots: sandbox.readRoots.filter(root => root !== '/runtime/codex-home'),
      }),
    },
    {
      reason: 'credential_root_collision',
      mutate: (sandbox: RuntimeFilesystemSandboxPolicy) => ({
        ...sandbox,
        mounts: [
          ...sandbox.mounts,
          {
            id: 'arbitrary',
            kind: 'approved_root' as const,
            root: '/runtime/codex-home',
            access: 'read_only' as const,
            description: 'Arbitrary duplicate.',
          },
        ],
      }),
    },
    {
      reason: 'credential_root_writable',
      mutate: (sandbox: RuntimeFilesystemSandboxPolicy) => ({
        ...sandbox,
        writeRoots: [...sandbox.writeRoots, '/runtime'],
      }),
    },
    {
      reason: 'credential_root_invalid',
      mutate: (sandbox: RuntimeFilesystemSandboxPolicy) => ({
        ...sandbox,
        readRoots: sandbox.readRoots.map(root =>
          root === '/runtime/codex-home' ? 'runtime/../codex-home' : root,
        ),
        mounts: sandbox.mounts.map(mount =>
          mount.id === 'codex-home' ? { ...mount, root: 'runtime/../codex-home' } : mount,
        ),
      }),
    },
  ])('fails closed for $reason', ({ reason, mutate }) => {
    expect(() =>
      CodexCredentialSandboxReconciliation.reconcile({
        prepared: preparedSandbox(),
        gateway: mutate(gatewaySandbox()),
      }),
    ).toThrowError(
      expect.objectContaining<Partial<CodexCredentialSandboxReconciliationError>>({
        reason,
      }),
    );
  });
});
