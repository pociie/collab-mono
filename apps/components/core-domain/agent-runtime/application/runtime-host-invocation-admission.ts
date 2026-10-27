import {
  inspectRuntimeHostCommandShape,
  isGloballyRoutableAddress,
  parseRuntimeNetworkUrl,
  RUNTIME_HOST_INVOCATION_POLICY_VERSION,
  runtimeNetworkAddressIdentity,
  runtimeHostPathOperandIndexes,
} from '../domain/tooling/runtime-host-invocation-policy.js';
import type {
  ParsedRuntimeNetworkUrl,
  RuntimeHostAdmissionEvidence,
  RuntimeHostInvocationProfile,
} from '../domain/tooling/runtime-host-invocation-policy.js';
import { decideSandboxRead, sandboxAllowsExecutable } from './runtime-filesystem-sandbox.js';
import type { RuntimeFilesystemSandboxPolicy } from './runtime-filesystem-sandbox.js';

export interface RuntimeHostCommandAdmissionInput {
  readonly profile?: RuntimeHostInvocationProfile;
  readonly policyVersion?: string;
  readonly executable: string;
  readonly args: readonly string[];
  readonly env?: NodeJS.ProcessEnv;
  readonly stdin?: string;
  readonly cwd?: string;
  readonly sandbox?: RuntimeFilesystemSandboxPolicy;
}

export interface RuntimeAdmittedHostCommand {
  readonly profile: RuntimeHostInvocationProfile;
  readonly executable: string;
  readonly args: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  readonly stdin?: string;
  readonly cwd: string;
  readonly sandbox: RuntimeFilesystemSandboxPolicy;
}

export interface RuntimeHostFilesystemAdmissionPort {
  canonicalize(path: string): Promise<string>;
  resolveExecutable(executable: string): Promise<RuntimeResolvedExecutable>;
}

export interface RuntimeResolvedExecutable {
  readonly entrypoint: string;
  readonly canonicalTarget: string;
}

export interface RuntimeHostEnvironmentAdmissionPort {
  snapshot(): Readonly<Record<string, string | undefined>>;
  readonly pathDelimiter?: string;
}

export interface RuntimeNetworkAddress {
  readonly address: string;
  readonly family: 4 | 6;
}

export interface RuntimeNetworkResolverPort {
  resolveAll(hostname: string): Promise<readonly RuntimeNetworkAddress[]>;
}

export interface RuntimeAdmittedNetworkTarget extends ParsedRuntimeNetworkUrl {
  readonly selectedAddress: string;
  readonly addressFamily: 4 | 6;
  readonly answerCount: number;
}

export class RuntimeHostInvocationAdmissionError extends Error {
  readonly profile?: RuntimeHostInvocationProfile;
  readonly category: RuntimeHostAdmissionEvidence['category'];
  readonly reasonCode: RuntimeHostAdmissionEvidence['reasonCode'];
  readonly findingCount: number;

  constructor(evidence: RuntimeHostAdmissionEvidence) {
    super('runtime host invocation blocked');
    this.name = 'RuntimeHostInvocationAdmissionError';
    this.profile = evidence.profile;
    this.category = evidence.category;
    this.reasonCode = evidence.reasonCode;
    this.findingCount = evidence.findingCount;
  }
}

const COMMON_ENVIRONMENT_KEYS = new Set([
  'HOME',
  'LANG',
  'LC_ALL',
  'LC_CTYPE',
  'LOGNAME',
  'NO_COLOR',
  'PATH',
  'TERM',
  'TMPDIR',
  'USER',
]);
const PROFILE_ENVIRONMENT_KEYS: Record<RuntimeHostInvocationProfile, ReadonlySet<string>> = {
  claude_model: new Set([
    'ANTHROPIC_API_KEY',
    'ANTHROPIC_BASE_URL',
    'CLAUDE_CODE_USE_BEDROCK',
    'CLAUDE_CODE_USE_VERTEX',
  ]),
  claude_version_probe: new Set(),
  codex_model: new Set(['OPENAI_API_KEY', 'OPENAI_BASE_URL']),
  codex_version_probe: new Set(),
  ollama_model: new Set(['OLLAMA_HOST', 'OLLAMA_KEEP_ALIVE', 'OLLAMA_MODELS', 'OLLAMA_NOHISTORY']),
  ollama_version_probe: new Set(),
  curl_public_fetch: new Set(['CURL_CA_BUNDLE', 'SSL_CERT_DIR', 'SSL_CERT_FILE']),
};
const MAX_ENVIRONMENT_VALUE_LENGTH = 1_000_000;
const MAX_DNS_ANSWERS = 16;
const SINGLE_PATH_ENVIRONMENT_KEYS = new Set([
  'HOME',
  'CODEX_HOME',
  'TMPDIR',
  'OLLAMA_MODELS',
  'CURL_CA_BUNDLE',
  'SSL_CERT_DIR',
  'SSL_CERT_FILE',
]);
const PATH_LIST_ENVIRONMENT_KEYS = new Set(['PATH']);

export function runtimeHostEnvironmentKeyNames(): readonly string[] {
  return [
    ...new Set([
      ...COMMON_ENVIRONMENT_KEYS,
      ...Object.values(PROFILE_ENVIRONMENT_KEYS).flatMap(keys => [...keys]),
    ]),
  ].sort();
}

function evidence(
  category: RuntimeHostAdmissionEvidence['category'],
  reasonCode: RuntimeHostAdmissionEvidence['reasonCode'],
  profile?: RuntimeHostInvocationProfile,
  findingCount = 1,
): RuntimeHostAdmissionEvidence {
  return { profile, category, reasonCode, findingCount };
}

function fail(
  category: RuntimeHostAdmissionEvidence['category'],
  reasonCode: RuntimeHostAdmissionEvidence['reasonCode'],
  profile?: RuntimeHostInvocationProfile,
  findingCount = 1,
): never {
  throw new RuntimeHostInvocationAdmissionError(
    evidence(category, reasonCode, profile, findingCount),
  );
}

function isKnownProfile(value: unknown): value is RuntimeHostInvocationProfile {
  return (
    value === 'claude_model' ||
    value === 'claude_version_probe' ||
    value === 'codex_model' ||
    value === 'codex_version_probe' ||
    value === 'ollama_model' ||
    value === 'ollama_version_probe' ||
    value === 'curl_public_fetch'
  );
}

function ownDataValue(input: object, key: PropertyKey): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(input, key);
  } catch {
    fail('profile', 'malformed_material');
  }
  if (!descriptor) return undefined;
  if (!('value' in descriptor)) fail('profile', 'malformed_material');
  return descriptor.value;
}

function snapshotCommand(
  input: RuntimeHostCommandAdmissionInput,
): RuntimeHostCommandAdmissionInput {
  if (!input || typeof input !== 'object') fail('profile', 'malformed_material');
  let ownKeys: readonly PropertyKey[];
  let prototype: object | null;
  try {
    ownKeys = Reflect.ownKeys(input);
    prototype = Object.getPrototypeOf(input);
  } catch {
    fail('profile', 'malformed_material');
  }
  const allowedKeys = new Set([
    'profile',
    'policyVersion',
    'executable',
    'args',
    'env',
    'stdin',
    'cwd',
    'sandbox',
    'proxyAuthority',
  ]);
  if (
    (prototype !== Object.prototype && prototype !== null) ||
    ownKeys.some(key => typeof key !== 'string' || !allowedKeys.has(key))
  ) {
    fail('profile', 'malformed_material');
  }

  const profile = ownDataValue(input, 'profile');
  const policyVersion = ownDataValue(input, 'policyVersion');
  const executable = ownDataValue(input, 'executable');
  const args = ownDataValue(input, 'args');
  const env = ownDataValue(input, 'env');
  const stdin = ownDataValue(input, 'stdin');
  const cwd = ownDataValue(input, 'cwd');
  const sandbox = ownDataValue(input, 'sandbox');

  const safeArgs = snapshotStringArray(args);
  const safeSandbox = sandbox === undefined ? undefined : snapshotSandbox(sandbox);
  if (
    !isKnownProfile(profile) ||
    policyVersion !== RUNTIME_HOST_INVOCATION_POLICY_VERSION ||
    typeof executable !== 'string' ||
    !safeArgs ||
    (env !== undefined && (!env || typeof env !== 'object' || Array.isArray(env))) ||
    (stdin !== undefined && typeof stdin !== 'string') ||
    (cwd !== undefined && typeof cwd !== 'string') ||
    (sandbox !== undefined && !safeSandbox)
  ) {
    fail('profile', profile === undefined ? 'missing_material' : 'malformed_material');
  }

  return {
    profile,
    policyVersion,
    executable,
    args: safeArgs,
    env: env as NodeJS.ProcessEnv | undefined,
    stdin,
    cwd,
    sandbox: safeSandbox,
  };
}

function snapshotStringArray(value: unknown): readonly string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  try {
    if (Object.getPrototypeOf(value) !== Array.prototype) return undefined;
    const descriptors = Object.getOwnPropertyDescriptors(value) as unknown as PropertyDescriptorMap;
    const lengthDescriptor = descriptors['length'];
    const length = lengthDescriptor?.value;
    if (
      !lengthDescriptor ||
      typeof length !== 'number' ||
      !Number.isInteger(length) ||
      length < 0 ||
      length > 256 ||
      Reflect.ownKeys(descriptors).some(
        key => typeof key !== 'string' || (key !== 'length' && !/^(0|[1-9]\d*)$/.test(key)),
      )
    ) {
      return undefined;
    }
    const strings: string[] = [];
    for (let index = 0; index < length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !('value' in descriptor) || typeof descriptor.value !== 'string') {
        return undefined;
      }
      strings.push(descriptor.value);
    }
    return strings;
  } catch {
    return undefined;
  }
}

function ownDataRecord(
  value: unknown,
  allowedKeys: ReadonlySet<string>,
): Readonly<Record<string, unknown>> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  try {
    const prototype = Object.getPrototypeOf(value);
    const descriptors = Object.getOwnPropertyDescriptors(value) as unknown as PropertyDescriptorMap;
    if (
      (prototype !== Object.prototype && prototype !== null) ||
      Reflect.ownKeys(descriptors).some(
        key => typeof key !== 'string' || !allowedKeys.has(key) || !('value' in descriptors[key]!),
      )
    ) {
      return undefined;
    }
    return Object.fromEntries(
      Object.entries(descriptors).map(([key, descriptor]) => [key, descriptor.value]),
    );
  } catch {
    return undefined;
  }
}

function snapshotMounts(value: unknown): RuntimeFilesystemSandboxPolicy['mounts'] | undefined {
  if (!Array.isArray(value)) return undefined;
  const entries = snapshotArrayValues(value);
  if (!entries) return undefined;
  const allowedKeys = new Set(['id', 'kind', 'root', 'access', 'description']);
  const mounts: RuntimeFilesystemSandboxPolicy['mounts'][number][] = [];
  for (const entry of entries) {
    const record = ownDataRecord(entry, allowedKeys);
    if (
      !record ||
      typeof record['id'] !== 'string' ||
      !['workspace', 'approved_root', 'artifact', 'session', 'temp'].includes(
        String(record['kind']),
      ) ||
      typeof record['root'] !== 'string' ||
      !['read_only', 'agent_write', 'runtime_write', 'ephemeral_write'].includes(
        String(record['access']),
      ) ||
      typeof record['description'] !== 'string'
    ) {
      return undefined;
    }
    mounts.push({
      id: record['id'],
      kind: record['kind'] as RuntimeFilesystemSandboxPolicy['mounts'][number]['kind'],
      root: record['root'],
      access: record['access'] as RuntimeFilesystemSandboxPolicy['mounts'][number]['access'],
      description: record['description'],
    });
  }
  return mounts;
}

function snapshotArrayValues(value: unknown): readonly unknown[] | undefined {
  if (!Array.isArray(value)) return undefined;
  try {
    if (Object.getPrototypeOf(value) !== Array.prototype) return undefined;
    const descriptors = Object.getOwnPropertyDescriptors(value) as unknown as PropertyDescriptorMap;
    const length = descriptors['length']?.value;
    if (
      typeof length !== 'number' ||
      !Number.isInteger(length) ||
      length < 0 ||
      length > 256 ||
      Reflect.ownKeys(descriptors).some(
        key => typeof key !== 'string' || (key !== 'length' && !/^(0|[1-9]\d*)$/.test(key)),
      )
    ) {
      return undefined;
    }
    const entries: unknown[] = [];
    for (let index = 0; index < length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !('value' in descriptor)) return undefined;
      entries.push(descriptor.value);
    }
    return entries;
  } catch {
    return undefined;
  }
}

function snapshotSandbox(value: unknown): RuntimeFilesystemSandboxPolicy | undefined {
  const record = ownDataRecord(
    value,
    new Set([
      'kind',
      'mode',
      'workspaceRoot',
      'artifactRoot',
      'sessionRoot',
      'tempRoot',
      'readRoots',
      'writeRoots',
      'mounts',
      'blockedPatterns',
      'allowSymlink',
      'maxReadBytes',
      'maxWriteBytes',
      'execution',
    ]),
  );
  if (!record) return undefined;
  const execution = ownDataRecord(
    record['execution'],
    new Set(['surface', 'cwd', 'allowedExecutables', 'inheritEnvironment', 'providerNativeTools']),
  );
  const readRoots = snapshotStringArray(record['readRoots']);
  const writeRoots = snapshotStringArray(record['writeRoots']);
  const blockedPatterns = snapshotStringArray(record['blockedPatterns']);
  const allowedExecutables = snapshotStringArray(execution?.['allowedExecutables']);
  const mounts = snapshotMounts(record['mounts']);
  const optionalString = (key: string) =>
    record[key] === undefined || typeof record[key] === 'string';
  if (
    record['kind'] !== 'runtime-filesystem-sandbox' ||
    !['read_only', 'proposal_only', 'workspace_write'].includes(String(record['mode'])) ||
    !['workspaceRoot', 'artifactRoot', 'sessionRoot', 'tempRoot'].every(optionalString) ||
    !readRoots ||
    !writeRoots ||
    !mounts ||
    !blockedPatterns ||
    typeof record['allowSymlink'] !== 'boolean' ||
    typeof record['maxReadBytes'] !== 'number' ||
    !Number.isFinite(record['maxReadBytes']) ||
    record['maxReadBytes'] < 0 ||
    typeof record['maxWriteBytes'] !== 'number' ||
    !Number.isFinite(record['maxWriteBytes']) ||
    record['maxWriteBytes'] < 0 ||
    !execution ||
    (execution['surface'] !== undefined &&
      !['local_cli', 'openai_agents_sdk', 'strands_agents_sdk', 'workflow_ai_client'].includes(
        String(execution['surface']),
      )) ||
    (execution['cwd'] !== undefined && typeof execution['cwd'] !== 'string') ||
    !allowedExecutables ||
    typeof execution['inheritEnvironment'] !== 'boolean' ||
    !['disabled', 'restricted', 'allowed'].includes(String(execution['providerNativeTools']))
  ) {
    return undefined;
  }
  return {
    kind: 'runtime-filesystem-sandbox',
    mode: record['mode'] as RuntimeFilesystemSandboxPolicy['mode'],
    workspaceRoot: record['workspaceRoot'] as string | undefined,
    artifactRoot: record['artifactRoot'] as string | undefined,
    sessionRoot: record['sessionRoot'] as string | undefined,
    tempRoot: record['tempRoot'] as string | undefined,
    readRoots,
    writeRoots,
    mounts,
    blockedPatterns,
    allowSymlink: record['allowSymlink'],
    maxReadBytes: record['maxReadBytes'],
    maxWriteBytes: record['maxWriteBytes'],
    execution: {
      surface: execution['surface'] as RuntimeFilesystemSandboxPolicy['execution']['surface'],
      cwd: execution['cwd'] as string | undefined,
      allowedExecutables,
      inheritEnvironment: execution['inheritEnvironment'],
      providerNativeTools: execution[
        'providerNativeTools'
      ] as RuntimeFilesystemSandboxPolicy['execution']['providerNativeTools'],
    },
  };
}

function executableBasename(value: string): string {
  return value.replaceAll('\\', '/').split('/').filter(Boolean).at(-1) ?? '';
}

function isAbsoluteMaterialPath(value: string): boolean {
  const normalized = value.replaceAll('\\', '/');
  return normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized);
}

function snapshotResolvedExecutable(value: unknown): RuntimeResolvedExecutable | undefined {
  const record = ownDataRecord(value, new Set(['entrypoint', 'canonicalTarget']));
  if (
    !record ||
    typeof record['entrypoint'] !== 'string' ||
    typeof record['canonicalTarget'] !== 'string' ||
    !record['entrypoint'] ||
    !record['canonicalTarget'] ||
    !isAbsoluteMaterialPath(record['entrypoint']) ||
    !isAbsoluteMaterialPath(record['canonicalTarget'])
  ) {
    return undefined;
  }
  return {
    entrypoint: record['entrypoint'],
    canonicalTarget: record['canonicalTarget'],
  };
}

function snapshotAmbientEnvironment(
  value: unknown,
): Readonly<Record<string, string | undefined>> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  try {
    const prototype = Object.getPrototypeOf(value);
    const descriptors = Object.getOwnPropertyDescriptors(value);
    if (
      (prototype !== Object.prototype && prototype !== null) ||
      Reflect.ownKeys(descriptors).some(
        key =>
          typeof key !== 'string' ||
          !('value' in descriptors[key]!) ||
          (descriptors[key]!.value !== undefined && typeof descriptors[key]!.value !== 'string'),
      )
    ) {
      return undefined;
    }
    return Object.freeze(
      Object.fromEntries(
        Object.entries(descriptors).map(([key, descriptor]) => [key, descriptor.value]),
      ),
    );
  } catch {
    return undefined;
  }
}

function clonedCanonicalSandbox(
  sandbox: RuntimeFilesystemSandboxPolicy,
  canonicalRoots: readonly string[],
  canonicalCwd: string,
): RuntimeFilesystemSandboxPolicy {
  const canonicalWorkspaceRoot = sandbox.workspaceRoot
    ? (canonicalRoots[sandbox.readRoots.indexOf(sandbox.workspaceRoot)] ?? canonicalCwd)
    : undefined;
  return {
    ...sandbox,
    workspaceRoot: canonicalWorkspaceRoot,
    readRoots: [...canonicalRoots],
    writeRoots: [],
    mounts: sandbox.mounts.map(mount => ({ ...mount })),
    blockedPatterns: [...sandbox.blockedPatterns],
    execution: {
      ...sandbox.execution,
      cwd: canonicalCwd,
      allowedExecutables: [...sandbox.execution.allowedExecutables],
      inheritEnvironment: false,
    },
  };
}

function isAdmittedRead(sandbox: RuntimeFilesystemSandboxPolicy, path: string): boolean {
  return decideSandboxRead(sandbox, path).decision === 'allow';
}

function pathParent(value: string): string {
  const normalized = value.replaceAll('\\', '/').replace(/\/+$/, '');
  const separator = normalized.lastIndexOf('/');
  return separator <= 0 ? '/' : normalized.slice(0, separator);
}

async function curatedEnvironment(
  profile: RuntimeHostInvocationProfile,
  ambient: Readonly<Record<string, string | undefined>>,
  explicit: NodeJS.ProcessEnv | undefined,
  filesystem: RuntimeHostFilesystemAdmissionPort,
  sandbox: RuntimeFilesystemSandboxPolicy,
  executable: RuntimeResolvedExecutable,
  pathDelimiter: string,
): Promise<Readonly<Record<string, string>>> {
  const allowed = new Set([...COMMON_ENVIRONMENT_KEYS, ...PROFILE_ENVIRONMENT_KEYS[profile]]);
  if (profile === 'codex_model' || profile === 'codex_version_probe') {
    allowed.delete('HOME');
  }
  const selected: Record<string, string> = {};
  for (const key of [...allowed].sort()) {
    const value = ambient[key];
    if (value === undefined) continue;
    if (
      typeof value !== 'string' ||
      value.includes('\0') ||
      value.length > MAX_ENVIRONMENT_VALUE_LENGTH
    ) {
      fail('environment', 'invalid_environment', profile);
    }
    if (value.length === 0 && PROFILE_ENVIRONMENT_KEYS[profile].has(key)) {
      continue;
    }
    if (SINGLE_PATH_ENVIRONMENT_KEYS.has(key)) {
      try {
        const canonical = await filesystem.canonicalize(value);
        if (isAdmittedRead(sandbox, canonical)) selected[key] = canonical;
      } catch {
        // Ambient compatibility material that cannot be proven inside the
        // canonical sandbox is omitted rather than forwarded.
      }
      continue;
    }
    if (PATH_LIST_ENVIRONMENT_KEYS.has(key)) {
      const trustedDirectories = new Set([
        pathParent(executable.entrypoint),
        pathParent(executable.canonicalTarget),
      ]);
      const canonicalEntries: string[] = [];
      for (const entry of value.split(pathDelimiter)) {
        if (!entry) continue;
        try {
          const canonical = await filesystem.canonicalize(entry);
          if (trustedDirectories.has(canonical) || isAdmittedRead(sandbox, canonical)) {
            canonicalEntries.push(canonical);
          }
        } catch {
          // Uninspectable ambient search entries are never inherited.
        }
      }
      const safeEntries = [...new Set([...canonicalEntries, ...trustedDirectories])];
      if (safeEntries.length > 0) selected[key] = safeEntries.join(pathDelimiter);
      continue;
    }
    selected[key] = value;
  }

  if (explicit !== undefined) {
    let descriptors: PropertyDescriptorMap;
    try {
      descriptors = Object.getOwnPropertyDescriptors(explicit);
    } catch {
      fail('environment', 'invalid_environment', profile);
    }
    if (Reflect.ownKeys(descriptors).some(key => typeof key !== 'string')) {
      fail('environment', 'invalid_environment', profile);
    }
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (
        !('value' in descriptor) ||
        typeof descriptor.value !== 'string' ||
        descriptor.value.includes('\0') ||
        descriptor.value.length > MAX_ENVIRONMENT_VALUE_LENGTH
      ) {
        fail('environment', 'invalid_environment', profile);
      }
      if (SINGLE_PATH_ENVIRONMENT_KEYS.has(key)) {
        let canonical: string;
        try {
          canonical = await filesystem.canonicalize(descriptor.value);
        } catch {
          fail('environment', 'invalid_environment', profile);
        }
        if (!isAdmittedRead(sandbox, canonical)) {
          fail('environment', 'invalid_environment', profile);
        }
        selected[key] = canonical;
      } else {
        selected[key] = descriptor.value;
      }
    }
  }
  return Object.freeze(selected);
}

export class RuntimeHostInvocationAdmission {
  constructor(
    private readonly filesystem: RuntimeHostFilesystemAdmissionPort,
    private readonly environment: RuntimeHostEnvironmentAdmissionPort,
    private readonly resolver: RuntimeNetworkResolverPort,
  ) {}

  async admitCommand(
    untrustedInput: RuntimeHostCommandAdmissionInput,
    proxyAuthorityValid = false,
  ): Promise<RuntimeAdmittedHostCommand> {
    try {
      return await this.admitCommandMaterial(untrustedInput, proxyAuthorityValid);
    } catch (error) {
      if (error instanceof RuntimeHostInvocationAdmissionError) throw error;
      fail('profile', 'malformed_material');
    }
  }

  private async admitCommandMaterial(
    untrustedInput: RuntimeHostCommandAdmissionInput,
    proxyAuthorityValid: boolean,
  ): Promise<RuntimeAdmittedHostCommand> {
    let input: RuntimeHostCommandAdmissionInput;
    try {
      input = snapshotCommand(untrustedInput);
    } catch (error) {
      if (error instanceof RuntimeHostInvocationAdmissionError) throw error;
      fail('profile', 'malformed_material');
    }
    const profile = input.profile;
    if (!profile) fail('profile', 'missing_material');
    if (!input.sandbox) fail('sandbox', 'sandbox_required', profile);

    const pathOperandIndexes = runtimeHostPathOperandIndexes(profile, input.args);
    if (!pathOperandIndexes) {
      const structuralDecision = inspectRuntimeHostCommandShape({
        profile,
        policyVersion: input.policyVersion,
        executableBasename: executableBasename(input.executable),
        args: input.args,
        stdin: input.stdin,
        explicitEnvironment: input.env,
        shell: false,
        sandboxPresent: true,
        sandboxMode: input.sandbox.mode,
        sandboxProviderNativeTools: input.sandbox.execution.providerNativeTools,
        executableAdmitted: true,
        cwdAdmitted: true,
        pathOperandsAdmitted: true,
        proxyAuthorityValid,
      });
      if (structuralDecision.decision === 'block') {
        throw new RuntimeHostInvocationAdmissionError(structuralDecision.evidence);
      }
      fail('argument', 'unknown_argument_shape', profile);
    }

    let executable: RuntimeResolvedExecutable;
    let canonicalRoots: readonly string[];
    let cwd: string;
    let canonicalPathOperands: readonly string[];
    try {
      const resolved = await this.filesystem.resolveExecutable(input.executable);
      const safeResolved = snapshotResolvedExecutable(resolved);
      if (!safeResolved) fail('executable', 'path_not_admitted', profile);
      const provedTarget = await this.filesystem.canonicalize(safeResolved.entrypoint);
      if (provedTarget !== safeResolved.canonicalTarget) {
        fail('executable', 'path_not_admitted', profile);
      }
      executable = safeResolved;
      canonicalRoots = await Promise.all(
        input.sandbox.readRoots.map(root => this.filesystem.canonicalize(root)),
      );
      const requestedCwd = input.cwd ?? input.sandbox.execution.cwd;
      if (!requestedCwd) fail('cwd', 'missing_material', profile);
      cwd = await this.filesystem.canonicalize(requestedCwd);
      canonicalPathOperands = await Promise.all(
        pathOperandIndexes.map(index => this.filesystem.canonicalize(input.args[index] ?? '')),
      );
    } catch (error) {
      if (error instanceof RuntimeHostInvocationAdmissionError) throw error;
      fail('path', 'path_not_admitted', profile);
    }
    if (canonicalRoots.length === 0) fail('sandbox', 'sandbox_required', profile);

    const canonicalSandbox = clonedCanonicalSandbox(input.sandbox, canonicalRoots, cwd);
    const args = [...input.args];
    pathOperandIndexes.forEach((index, operandIndex) => {
      args[index] = canonicalPathOperands[operandIndex] ?? '';
    });
    const executableAllowed =
      executableBasename(input.executable) === executableBasename(executable.entrypoint) &&
      sandboxAllowsExecutable(canonicalSandbox, executable.entrypoint);
    const cwdAllowed = isAdmittedRead(canonicalSandbox, cwd);
    const pathOperandsAllowed = canonicalPathOperands.every(path =>
      isAdmittedRead(canonicalSandbox, path),
    );
    const decision = inspectRuntimeHostCommandShape({
      profile,
      policyVersion: input.policyVersion,
      executableBasename: executableBasename(executable.entrypoint),
      args,
      stdin: input.stdin,
      explicitEnvironment: input.env,
      shell: false,
      sandboxPresent: true,
      sandboxMode: canonicalSandbox.mode,
      sandboxProviderNativeTools: canonicalSandbox.execution.providerNativeTools,
      executableAdmitted: executableAllowed,
      cwdAdmitted: cwdAllowed,
      pathOperandsAdmitted: pathOperandsAllowed,
      proxyAuthorityValid,
    });
    if (decision.decision === 'block') {
      throw new RuntimeHostInvocationAdmissionError(decision.evidence);
    }
    const ambientEnvironment = snapshotAmbientEnvironment(this.environment.snapshot());
    if (!ambientEnvironment) {
      fail('environment', 'invalid_environment', profile);
    }

    return Object.freeze({
      profile,
      executable: executable.canonicalTarget,
      args: Object.freeze(args),
      env: await curatedEnvironment(
        profile,
        ambientEnvironment,
        input.env,
        this.filesystem,
        canonicalSandbox,
        executable,
        this.environment.pathDelimiter === ';' ? ';' : ':',
      ),
      stdin: input.stdin,
      cwd,
      sandbox: canonicalSandbox,
    });
  }

  async admitNetworkUrl(value: unknown): Promise<RuntimeAdmittedNetworkTarget> {
    try {
      return await this.admitNetworkTarget(value);
    } catch (error) {
      if (error instanceof RuntimeHostInvocationAdmissionError) throw error;
      fail('network', 'network_connection_denied', 'curl_public_fetch');
    }
  }

  private async admitNetworkTarget(value: unknown): Promise<RuntimeAdmittedNetworkTarget> {
    const parsed = parseRuntimeNetworkUrl(value);
    if (parsed.decision === 'block') {
      throw new RuntimeHostInvocationAdmissionError(parsed.evidence);
    }
    const target = parsed.target;
    const literalFamily = target.hostname.includes(':')
      ? 6
      : /^\d+\.\d+\.\d+\.\d+$/.test(target.hostname)
        ? 4
        : undefined;

    let answers: readonly RuntimeNetworkAddress[];
    try {
      answers = literalFamily
        ? [{ address: target.hostname, family: literalFamily }]
        : await this.resolver.resolveAll(target.hostname);
    } catch {
      fail('dns', 'dns_resolution_failed', 'curl_public_fetch');
    }
    if (
      answers.length === 0 ||
      answers.some(
        answer =>
          !answer ||
          (answer.family !== 4 && answer.family !== 6) ||
          typeof answer.address !== 'string' ||
          runtimeNetworkAddressIdentity(answer.address, answer.family) === undefined,
      )
    ) {
      fail('dns', 'dns_answer_set_denied', 'curl_public_fetch', answers.length || 1);
    }
    if (answers.some(answer => !isGloballyRoutableAddress(answer.address, answer.family))) {
      fail('address', 'non_global_address_denied', 'curl_public_fetch', answers.length);
    }

    const unique = new Map<string, RuntimeNetworkAddress>();
    for (const answer of answers) {
      const identity = runtimeNetworkAddressIdentity(answer.address, answer.family);
      if (identity && !unique.has(identity)) {
        unique.set(identity, {
          address: answer.address.toLowerCase(),
          family: answer.family,
        });
      }
    }
    if (unique.size === 0 || unique.size > MAX_DNS_ANSWERS) {
      fail('dns', 'dns_answer_set_denied', 'curl_public_fetch', unique.size || 1);
    }
    const normalized = [...unique.entries()]
      .map(([identity, answer]) => ({ ...answer, identity }))
      .sort(
        (left, right) => left.family - right.family || left.identity.localeCompare(right.identity),
      );
    const selected = normalized[0];
    if (!selected) fail('dns', 'dns_answer_set_denied', 'curl_public_fetch');
    return Object.freeze({
      ...target,
      selectedAddress: selected.address,
      addressFamily: selected.family,
      answerCount: normalized.length,
    });
  }
}
