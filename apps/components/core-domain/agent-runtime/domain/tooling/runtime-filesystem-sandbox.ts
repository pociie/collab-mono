export type RuntimeExecutionSurface = 'local_cli' | 'openai_agents_sdk' | 'strands_agents_sdk';

export interface RuntimeFilesystemToolPolicy {
  readonly fileRead?: 'disabled' | 'workspaceOnly' | 'approvedRoots' | 'allowedRoots';
  readonly workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
  readonly approvedRoots?: readonly string[];
  readonly blockedPatterns?: readonly string[];
  readonly providerNativeTools?: 'disabled' | 'restricted' | 'allowed';
}

export type RuntimeFilesystemAccessMode = 'read_only' | 'proposal_only' | 'workspace_write';

export type SandboxPathDecision =
  | { readonly decision: 'allow'; readonly root: string; readonly target: string }
  | {
      readonly decision: 'block';
      readonly target: string;
      readonly reason: string;
      readonly labels: readonly string[];
    };

export interface ExecutionSurfaceSandboxPolicy {
  readonly surface?: RuntimeExecutionSurface | 'workflow_ai_client';
  readonly cwd?: string;
  readonly allowedExecutables: readonly string[];
  readonly inheritEnvironment: boolean;
  readonly providerNativeTools: 'disabled' | 'restricted' | 'allowed';
}

export type RuntimeFilesystemMountKind =
  | 'workspace'
  | 'approved_root'
  | 'artifact'
  | 'session'
  | 'temp';

export type RuntimeFilesystemMountAccess =
  | 'read_only'
  | 'agent_write'
  | 'runtime_write'
  | 'ephemeral_write';

export interface RuntimeFilesystemMount {
  readonly id: string;
  readonly kind: RuntimeFilesystemMountKind;
  readonly root: string;
  readonly access: RuntimeFilesystemMountAccess;
  readonly description: string;
}

function cloneMount(mount: RuntimeFilesystemMount): RuntimeFilesystemMount {
  return { ...mount };
}

function cloneExecutionPolicy(
  policy: ExecutionSurfaceSandboxPolicy,
): ExecutionSurfaceSandboxPolicy {
  return {
    ...policy,
    allowedExecutables: [...policy.allowedExecutables],
  };
}

function cloneSandboxPolicy(
  policy: RuntimeFilesystemSandboxPolicy,
): RuntimeFilesystemSandboxPolicy {
  return {
    ...policy,
    readRoots: [...policy.readRoots],
    writeRoots: [...policy.writeRoots],
    mounts: policy.mounts.map(cloneMount),
    blockedPatterns: [...policy.blockedPatterns],
    execution: cloneExecutionPolicy(policy.execution),
  };
}

function clonePathDecision(decision: SandboxPathDecision): SandboxPathDecision {
  if (decision.decision === 'allow') {
    return { ...decision };
  }
  return {
    ...decision,
    labels: [...decision.labels],
  };
}

export interface RuntimeFilesystemSandboxPolicy {
  readonly kind: 'runtime-filesystem-sandbox';
  readonly mode: RuntimeFilesystemAccessMode;
  readonly workspaceRoot?: string;
  readonly artifactRoot?: string;
  readonly sessionRoot?: string;
  readonly tempRoot?: string;
  readonly readRoots: readonly string[];
  readonly writeRoots: readonly string[];
  readonly mounts: readonly RuntimeFilesystemMount[];
  readonly blockedPatterns: readonly string[];
  readonly allowSymlink: boolean;
  readonly maxReadBytes: number;
  readonly maxWriteBytes: number;
  readonly execution: ExecutionSurfaceSandboxPolicy;
}

export interface ResolveRuntimeFilesystemSandboxInput {
  readonly workspaceRoot?: string;
  readonly artifactRoot?: string;
  readonly sessionRoot?: string;
  readonly tempRoot?: string;
  readonly toolPolicy?: RuntimeFilesystemToolPolicy;
  readonly surface?: RuntimeExecutionSurface | 'workflow_ai_client';
}

const DEFAULT_MAX_READ_BYTES = 200_000;
const DEFAULT_MAX_WRITE_BYTES = 1_000_000;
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

function normalizeSeparators(path: string): string {
  return path.split('\\').join('/');
}

function isAbsolutePath(path: string): boolean {
  const normalized = normalizeSeparators(path);
  return normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized);
}

function pathRoot(path: string): string {
  const normalized = normalizeSeparators(path);
  if (normalized.startsWith('/')) return '/';
  const drive = normalized.match(/^[A-Za-z]:\//)?.[0];
  return drive ?? '';
}

function normalizePath(path: string): string {
  const normalized = normalizeSeparators(path.trim());
  if (!normalized) return '.';
  const root = pathRoot(normalized);
  const body = root ? normalized.slice(root.length) : normalized;
  const segments: string[] = [];
  for (const segment of body.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (segments.length > 0 && segments[segments.length - 1] !== '..') {
        segments.pop();
        continue;
      }
      if (!root) segments.push(segment);
      continue;
    }
    segments.push(segment);
  }
  const joined = segments.join('/');
  if (root) return joined ? `${root}${joined}` : root;
  return joined || '.';
}

function resolvePath(...parts: string[]): string {
  let resolved = '';
  for (const part of parts) {
    if (!part.trim()) continue;
    const normalized = normalizeSeparators(part);
    resolved = isAbsolutePath(normalized)
      ? normalized
      : resolved
        ? `${resolved}/${normalized}`
        : normalized;
  }
  return normalizePath(resolved || '.');
}

function pathBasename(path: string): string {
  const normalized = normalizePath(path);
  if (normalized === '/' || /^[A-Za-z]:\/$/.test(normalized)) return normalized;
  const withoutTrailingSlash = normalized.replace(/\/+$/, '');
  return withoutTrailingSlash.slice(withoutTrailingSlash.lastIndexOf('/') + 1);
}

function relativePath(root: string, target: string): string {
  const from = normalizePath(root);
  const to = normalizePath(target);
  if (from === to) return '';
  const fromRoot = pathRoot(from);
  const toRoot = pathRoot(to);
  if (fromRoot !== toRoot) return to;
  const fromParts = from.slice(fromRoot.length).split('/').filter(Boolean);
  const toParts = to.slice(toRoot.length).split('/').filter(Boolean);
  let shared = 0;
  while (
    shared < fromParts.length &&
    shared < toParts.length &&
    fromParts[shared] === toParts[shared]
  ) {
    shared += 1;
  }
  return (
    [
      ...Array.from({ length: fromParts.length - shared }, () => '..'),
      ...toParts.slice(shared),
    ].join('/') || ''
  );
}

function compactRoots(...roots: Array<string | undefined>): string[] {
  return [
    ...new Set(
      roots
        .map(root => root?.trim())
        .filter((root): root is string => Boolean(root))
        .map(root => resolvePath(root)),
    ),
  ];
}

function accessModeFor(
  policy: RuntimeFilesystemToolPolicy | undefined,
): RuntimeFilesystemAccessMode {
  if (allowsWorkspaceWrite(policy)) return 'workspace_write';
  if (policy?.workspaceEdit === 'proposalOnly') return 'proposal_only';
  return 'read_only';
}

function allowsWorkspaceWrite(policy: RuntimeFilesystemToolPolicy | undefined): boolean {
  return policy?.workspaceEdit === 'allowed';
}

function workspaceMountAccess(
  policy: RuntimeFilesystemToolPolicy | undefined,
): RuntimeFilesystemMountAccess {
  return allowsWorkspaceWrite(policy) ? 'agent_write' : 'read_only';
}

function providerNativeToolsMode(
  policy: RuntimeFilesystemToolPolicy | undefined,
): RuntimeFilesystemSandboxPolicy['execution']['providerNativeTools'] {
  return policy?.providerNativeTools === 'allowed' ? 'allowed' : 'disabled';
}

function pathWithin(root: string, target: string): boolean {
  const rel = relativePath(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolutePath(rel));
}

function globPatternToRegExp(pattern: string): RegExp {
  const normalized = pattern.split('\\').join('/');
  const escaped = normalized
    .replace(/\*\*\//g, '__GLOBSTAR_SLASH__')
    .replace(/\*\*/g, '__GLOBSTAR__')
    .replace(/\*/g, '__STAR__')
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/__GLOBSTAR_SLASH__/g, '(?:.*\\/)?')
    .replace(/__GLOBSTAR__/g, '.*')
    .replace(/__STAR__/g, '[^/]*');
  return new RegExp(`^${escaped}$`);
}

function normalizedRelativePath(root: string, target: string): string {
  const rel = relativePath(root, target);
  return rel === '' ? pathBasename(target) : rel.split('\\').join('/');
}

function matchesBlockedPattern(
  policy: Pick<RuntimeFilesystemSandboxPolicy, 'blockedPatterns'>,
  target: string,
  root: string,
): string | undefined {
  const rel = normalizedRelativePath(root, target);
  return policy.blockedPatterns.find(pattern => globPatternToRegExp(pattern).test(rel));
}

function mountIdFor(kind: RuntimeFilesystemMountKind, root: string): string {
  return `${kind}:${pathBasename(root) || root}`;
}

function mountFor(input: {
  readonly kind: RuntimeFilesystemMountKind;
  readonly root: string | undefined;
  readonly access: RuntimeFilesystemMountAccess;
  readonly description: string;
}): RuntimeFilesystemMount | undefined {
  if (!input.root) return undefined;
  return {
    id: mountIdFor(input.kind, input.root),
    kind: input.kind,
    root: input.root,
    access: input.access,
    description: input.description,
  };
}

function uniqueMounts(
  mounts: ReadonlyArray<RuntimeFilesystemMount | undefined>,
): readonly RuntimeFilesystemMount[] {
  return mounts
    .filter((mount): mount is RuntimeFilesystemMount => Boolean(mount))
    .filter(
      (mount, index, all) =>
        all.findIndex(
          candidate => candidate.kind === mount.kind && candidate.root === mount.root,
        ) === index,
    );
}

export class RuntimeFilesystemSandboxPolicyResolver {
  resolve(input: ResolveRuntimeFilesystemSandboxInput): RuntimeFilesystemSandboxPolicy {
    const resolvedWorkspaceRoot = input.workspaceRoot
      ? resolvePath(input.workspaceRoot)
      : undefined;
    const approvedRoots = compactRoots(
      ...(input.toolPolicy?.approvedRoots ?? []),
      resolvedWorkspaceRoot,
    );
    const artifactRoot = input.artifactRoot ? resolvePath(input.artifactRoot) : undefined;
    const sessionRoot = input.sessionRoot ? resolvePath(input.sessionRoot) : undefined;
    const tempRoot = input.tempRoot ? resolvePath(input.tempRoot) : undefined;
    const readRoots = compactRoots(...approvedRoots, artifactRoot, sessionRoot, tempRoot);
    const writeRoots = allowsWorkspaceWrite(input.toolPolicy)
      ? compactRoots(resolvedWorkspaceRoot)
      : [];
    const workspaceRoot = resolvedWorkspaceRoot;
    const mounts = this.runtimeMounts({
      resolvedWorkspaceRoot,
      approvedRoots,
      workspaceRoot,
      artifactRoot,
      sessionRoot,
      tempRoot,
      toolPolicy: input.toolPolicy,
    });

    return {
      kind: 'runtime-filesystem-sandbox',
      mode: accessModeFor(input.toolPolicy),
      workspaceRoot,
      artifactRoot,
      sessionRoot,
      tempRoot,
      readRoots,
      writeRoots,
      mounts,
      blockedPatterns: input.toolPolicy?.blockedPatterns ?? DEFAULT_BLOCKED_PATTERNS,
      allowSymlink: false,
      maxReadBytes: DEFAULT_MAX_READ_BYTES,
      maxWriteBytes: DEFAULT_MAX_WRITE_BYTES,
      execution: {
        surface: input.surface,
        cwd: resolvedWorkspaceRoot ?? tempRoot,
        allowedExecutables: DEFAULT_ALLOWED_EXECUTABLES,
        inheritEnvironment: true,
        providerNativeTools: providerNativeToolsMode(input.toolPolicy),
      },
    };
  }

  private runtimeMounts(input: {
    readonly resolvedWorkspaceRoot: string | undefined;
    readonly approvedRoots: readonly string[];
    readonly workspaceRoot: string | undefined;
    readonly artifactRoot: string | undefined;
    readonly sessionRoot: string | undefined;
    readonly tempRoot: string | undefined;
    readonly toolPolicy: RuntimeFilesystemToolPolicy | undefined;
  }): readonly RuntimeFilesystemMount[] {
    return uniqueMounts([
      mountFor({
        kind: 'workspace',
        root: input.resolvedWorkspaceRoot,
        access: workspaceMountAccess(input.toolPolicy),
        description: 'Active project workspace used for source inspection and approved edits.',
      }),
      ...input.approvedRoots
        .filter(root => root !== input.workspaceRoot)
        .map(root =>
          mountFor({
            kind: 'approved_root' as const,
            root,
            access: 'read_only' as const,
            description: 'Additional user-approved context root.',
          }),
        ),
      mountFor({
        kind: 'artifact',
        root: input.artifactRoot,
        access: 'read_only',
        description: 'Sanitized immutable execution evidence under .collab/artifacts.',
      }),
      mountFor({
        kind: 'session',
        root: input.sessionRoot,
        access: 'runtime_write',
        description: 'Collab runtime session, handoff, and continuation state.',
      }),
      mountFor({
        kind: 'temp',
        root: input.tempRoot,
        access: 'ephemeral_write',
        description: 'Transient runtime scratch space for the current execution surface.',
      }),
    ]);
  }
}

export class RuntimeFilesystemMountInventory {
  private constructor(private readonly mountsValue: readonly RuntimeFilesystemMount[]) {}

  static fromPolicy(policy?: RuntimeFilesystemSandboxPolicy): RuntimeFilesystemMountInventory {
    return new RuntimeFilesystemMountInventory((policy?.mounts ?? []).map(cloneMount));
  }

  mounts(): readonly RuntimeFilesystemMount[] {
    return this.mountsValue.map(cloneMount);
  }

  environmentValue(): string {
    return JSON.stringify(this.mounts());
  }

  empty(): boolean {
    return this.mountsValue.length === 0;
  }
}

export class SandboxPathAccess {
  private constructor(private readonly decision: SandboxPathDecision) {}

  static from(decision: SandboxPathDecision): SandboxPathAccess {
    return new SandboxPathAccess(clonePathDecision(decision));
  }

  allowed(): boolean {
    return this.decision.decision === 'allow';
  }

  blocked(): boolean {
    return !this.allowed();
  }

  target(): string {
    return this.decision.target;
  }

  root(): string | undefined {
    return this.decision.decision === 'allow' ? this.decision.root : undefined;
  }

  reason(): string | undefined {
    return this.decision.decision === 'block' ? this.decision.reason : undefined;
  }

  labels(): readonly string[] {
    return this.decision.decision === 'block' ? [...this.decision.labels] : [];
  }

  snapshot(): SandboxPathDecision {
    return clonePathDecision(this.decision);
  }
}

export class RuntimeFilesystemSandbox {
  private constructor(private readonly policy: RuntimeFilesystemSandboxPolicy) {}

  static from(policy: RuntimeFilesystemSandboxPolicy): RuntimeFilesystemSandbox {
    return new RuntimeFilesystemSandbox(cloneSandboxPolicy(policy));
  }

  static resolve(
    input: ResolveRuntimeFilesystemSandboxInput,
    resolver: RuntimeFilesystemSandboxPolicyResolver,
  ): RuntimeFilesystemSandbox {
    return RuntimeFilesystemSandbox.from(resolver.resolve(input));
  }

  snapshot(): RuntimeFilesystemSandboxPolicy {
    return cloneSandboxPolicy(this.policy);
  }

  decideRead(targetPath: string): SandboxPathDecision {
    const target = this.resolveTarget(targetPath, this.policy.readRoots);
    const root = this.policy.readRoots.find(candidate => pathWithin(candidate, target));
    return root
      ? this.decideWithinRoot(target, root)
      : {
          decision: 'block',
          target,
          reason: 'path is outside runtime sandbox read roots',
          labels: ['sandbox:path_outside_read_roots'],
        };
  }

  decideWrite(targetPath: string): SandboxPathDecision {
    const target = this.resolveTarget(targetPath, this.policy.writeRoots);
    const root = this.policy.writeRoots.find(candidate => pathWithin(candidate, target));
    return root
      ? this.decideWithinRoot(target, root)
      : {
          decision: 'block',
          target,
          reason: 'path is outside runtime sandbox write roots',
          labels: ['sandbox:path_outside_write_roots'],
        };
  }

  allowsExecutable(executable: string): boolean {
    const name = pathBasename(executable);
    return this.policy.execution.allowedExecutables.some(
      allowed => allowed === name || allowed === executable,
    );
  }

  mountForPath(targetPath: string): RuntimeFilesystemMount | undefined {
    const target = this.resolveTarget(targetPath, this.policy.readRoots);
    return this.policy.mounts
      .filter(mount => pathWithin(mount.root, target))
      .sort((a, b) => b.root.length - a.root.length)[0];
  }

  environment(): Record<string, string> {
    return {
      COLLAB_RUNTIME_SANDBOX_MODE: this.policy.mode,
      COLLAB_RUNTIME_WORKSPACE_ROOT: this.policy.workspaceRoot ?? '',
      COLLAB_RUNTIME_ARTIFACT_ROOT: this.policy.artifactRoot ?? '',
      COLLAB_RUNTIME_SESSION_ROOT: this.policy.sessionRoot ?? '',
      COLLAB_RUNTIME_TEMP_ROOT: this.policy.tempRoot ?? '',
      COLLAB_RUNTIME_READ_ROOTS: this.policy.readRoots.join(':'),
      COLLAB_RUNTIME_WRITE_ROOTS: this.policy.writeRoots.join(':'),
      COLLAB_RUNTIME_MOUNTS: JSON.stringify(this.policy.mounts),
      COLLAB_RUNTIME_PROVIDER_NATIVE_TOOLS: this.policy.execution.providerNativeTools,
    };
  }

  instructions(): string {
    return [
      'Collab Runtime filesystem sandbox:',
      `- Mode: ${this.policy.mode}`,
      `- Workspace root: ${this.policy.workspaceRoot ?? '(none)'}`,
      `- Read roots: ${this.policy.readRoots.join(', ') || '(none)'}`,
      `- Write roots: ${this.policy.writeRoots.join(', ') || '(none)'}`,
      `- Blocked file patterns: ${this.policy.blockedPatterns.join(', ') || '(none)'}`,
      `- Provider-native tools: ${this.policy.execution.providerNativeTools}`,
      ...this.mountInstructions(),
      '- Treat paths outside these mounts as unavailable, even if the selected SDK or CLI can technically access them.',
      '- When provider-native SDK file, patch, or shell tools are available, use them within the compatible runtime mount only.',
      '- Treat artifact mounts as user-managed configuration and session mounts as runtime state, not as general workspace edit targets.',
    ].join('\n');
  }

  private resolveTarget(targetPath: string, roots: readonly string[]): string {
    return isAbsolutePath(targetPath)
      ? resolvePath(targetPath)
      : resolvePath(this.policy.workspaceRoot ?? roots[0] ?? '.', targetPath);
  }

  private decideWithinRoot(target: string, root: string): SandboxPathDecision {
    const blocked = matchesBlockedPattern(this.policy, target, root);
    if (blocked) {
      return {
        decision: 'block',
        target,
        reason: `path matches blocked pattern: ${blocked}`,
        labels: ['sandbox:path_blocked_pattern', `pattern:${blocked}`],
      };
    }
    return { decision: 'allow', root, target };
  }

  private mountInstructions(): string[] {
    const mounts = this.policy.mounts.map(
      mount => `- ${mount.kind} (${mount.access}): ${mount.root} — ${mount.description}`,
    );
    return mounts.length > 0 ? ['Runtime mounts:', ...mounts] : [];
  }
}

export function resolveRuntimeFilesystemSandboxPolicy(
  input: ResolveRuntimeFilesystemSandboxInput,
  resolver: RuntimeFilesystemSandboxPolicyResolver,
): RuntimeFilesystemSandboxPolicy {
  return resolver.resolve(input);
}

export function decideSandboxRead(
  policy: RuntimeFilesystemSandboxPolicy,
  targetPath: string,
): SandboxPathDecision {
  return RuntimeFilesystemSandbox.from(policy).decideRead(targetPath);
}

export function decideSandboxWrite(
  policy: RuntimeFilesystemSandboxPolicy,
  targetPath: string,
): SandboxPathDecision {
  return RuntimeFilesystemSandbox.from(policy).decideWrite(targetPath);
}

export function sandboxAllowsExecutable(
  policy: RuntimeFilesystemSandboxPolicy | undefined,
  executable: string,
): boolean {
  if (!policy) return true;
  return RuntimeFilesystemSandbox.from(policy).allowsExecutable(executable);
}

export function runtimeFilesystemMountForPath(
  policy: RuntimeFilesystemSandboxPolicy,
  targetPath: string,
): RuntimeFilesystemMount | undefined {
  return RuntimeFilesystemSandbox.from(policy).mountForPath(targetPath);
}

export function runtimeFilesystemSandboxEnvironment(
  policy: RuntimeFilesystemSandboxPolicy | undefined,
): Record<string, string> {
  if (!policy) return {};
  return RuntimeFilesystemSandbox.from(policy).environment();
}

export function runtimeFilesystemSandboxInstructions(
  policy: RuntimeFilesystemSandboxPolicy | undefined,
): string {
  if (!policy) return '';
  return RuntimeFilesystemSandbox.from(policy).instructions();
}
