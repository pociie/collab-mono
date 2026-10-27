import type { RuntimeFilesystemSandboxPolicy } from './prompt-run-runtime-snapshots.js';

const CODEX_HOME_MOUNT_ID = 'codex-home';
const CODEX_HOME_DESCRIPTION = 'Codex CLI home mounted read-only.';

export type CodexCredentialSandboxReconciliationFailure =
  | 'credential_mount_duplicate'
  | 'credential_mount_invalid'
  | 'credential_root_invalid'
  | 'credential_root_mismatch'
  | 'credential_root_collision'
  | 'credential_root_writable';

export class CodexCredentialSandboxReconciliationError extends Error {
  readonly name = 'CodexCredentialSandboxReconciliationError';

  constructor(readonly reason: CodexCredentialSandboxReconciliationFailure) {
    super(`Codex credential sandbox reconciliation failed: ${reason}`);
  }
}

export class CodexCredentialSandboxReconciliation {
  static reconcile(input: {
    readonly prepared: RuntimeFilesystemSandboxPolicy;
    readonly gateway: RuntimeFilesystemSandboxPolicy;
  }): RuntimeFilesystemSandboxPolicy {
    const credentialMounts = (input.gateway.mounts ?? []).filter(
      mount => mount.id === CODEX_HOME_MOUNT_ID,
    );
    if (credentialMounts.length === 0) return input.prepared;
    if (credentialMounts.length !== 1) fail('credential_mount_duplicate');

    const credentialMount = credentialMounts[0]!;
    if (
      credentialMount.kind !== 'approved_root' ||
      credentialMount.access !== 'read_only' ||
      credentialMount.description !== CODEX_HOME_DESCRIPTION
    ) {
      fail('credential_mount_invalid');
    }

    const credentialRoot = credentialMount.root;
    if (!isCanonicalAbsoluteCredentialRoot(credentialRoot)) fail('credential_root_invalid');
    if (countExact(input.gateway.readRoots, credentialRoot) !== 1) {
      fail('credential_root_mismatch');
    }
    if ((input.gateway.mounts ?? []).filter(mount => mount.root === credentialRoot).length !== 1) {
      fail('credential_root_collision');
    }
    if (hasWritableCoverage(input.gateway, credentialRoot)) fail('credential_root_writable');
    if (
      (input.prepared.mounts ?? []).some(
        mount => mount.id === CODEX_HOME_MOUNT_ID || mount.root === credentialRoot,
      )
    ) {
      fail('credential_root_collision');
    }
    if (hasWritableCoverage(input.prepared, credentialRoot)) fail('credential_root_writable');
    if (countExact(input.prepared.readRoots, credentialRoot) > 1) {
      fail('credential_root_collision');
    }

    return Object.freeze({
      ...input.prepared,
      readRoots: Object.freeze(
        countExact(input.prepared.readRoots, credentialRoot) === 1
          ? [...input.prepared.readRoots]
          : [...input.prepared.readRoots, credentialRoot],
      ),
      mounts: Object.freeze([
        ...input.prepared.mounts.map(mount => Object.freeze({ ...mount })),
        Object.freeze({ ...credentialMount }),
      ]),
    });
  }
}

function countExact(values: readonly string[] | undefined, expected: string): number {
  return (values ?? []).filter(value => value === expected).length;
}

function hasWritableCoverage(
  policy: RuntimeFilesystemSandboxPolicy,
  credentialRoot: string,
): boolean {
  if ((policy.writeRoots ?? []).some(root => pathCovers(root, credentialRoot))) return true;
  return (policy.mounts ?? []).some(
    mount => mount.access !== 'read_only' && pathCovers(mount.root, credentialRoot),
  );
}

function pathCovers(root: string, target: string): boolean {
  const normalizedRoot = normalizePath(root);
  const normalizedTarget = normalizePath(target);
  return normalizedTarget === normalizedRoot || normalizedTarget.startsWith(`${normalizedRoot}/`);
}

function isCanonicalAbsoluteCredentialRoot(value: string): boolean {
  if (!value || value !== value.trim()) return false;
  const normalized = value.replace(/\\/gu, '/');
  if (!(normalized.startsWith('/') || /^[A-Za-z]:\//u.test(normalized))) return false;
  if (normalized === '/' || /^[A-Za-z]:\/$/u.test(normalized)) return false;
  if (normalized.endsWith('/') || normalized.includes('//')) return false;
  return normalized.split('/').every(segment => segment !== '.' && segment !== '..');
}

function normalizePath(value: string): string {
  const normalized = value.replace(/\\/gu, '/').replace(/\/+$/u, '');
  return /^[A-Za-z]:\//u.test(normalized)
    ? `${normalized[0]!.toLocaleLowerCase()}${normalized.slice(1)}`
    : normalized;
}

function fail(reason: CodexCredentialSandboxReconciliationFailure): never {
  throw new CodexCredentialSandboxReconciliationError(reason);
}
