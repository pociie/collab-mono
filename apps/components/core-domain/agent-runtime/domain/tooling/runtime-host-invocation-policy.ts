export type RuntimeHostInvocationProfile =
  | 'claude_model'
  | 'claude_version_probe'
  | 'codex_model'
  | 'codex_version_probe'
  | 'ollama_model'
  | 'ollama_version_probe'
  | 'curl_public_fetch';

export const RUNTIME_HOST_INVOCATION_POLICY_VERSION = 'g2-a1-v1';

export const CODEX_DISABLED_FEATURES = Object.freeze([
  'shell_tool',
  'unified_exec',
  'shell_snapshot',
  'apps',
  'enable_mcp_apps',
  'plugins',
  'remote_plugin',
  'browser_use',
  'browser_use_external',
  'browser_use_full_cdp_access',
  'in_app_browser',
  'computer_use',
  'image_generation',
  'multi_agent',
  'multi_agent_v2',
  'skill_search',
  'skill_mcp_dependency_install',
  'view_image',
  'standalone_web_search',
  'tool_call_mcp_elicitation',
] as const);

export type RuntimeHostMaterialCategory =
  | 'profile'
  | 'executable'
  | 'argument'
  | 'stdin'
  | 'environment'
  | 'sandbox'
  | 'cwd'
  | 'path'
  | 'url'
  | 'dns'
  | 'address'
  | 'proxy'
  | 'network';

export type RuntimeHostAdmissionReasonCode =
  | 'missing_material'
  | 'malformed_material'
  | 'unsupported_profile'
  | 'unexpected_executable'
  | 'shell_evaluation_denied'
  | 'unknown_argument_shape'
  | 'provider_capability_denied'
  | 'invalid_stdin'
  | 'invalid_environment'
  | 'sandbox_required'
  | 'path_not_admitted'
  | 'unsupported_url'
  | 'url_credentials_denied'
  | 'local_hostname_denied'
  | 'dns_resolution_failed'
  | 'dns_answer_set_denied'
  | 'non_global_address_denied'
  | 'proxy_authority_denied'
  | 'network_connection_denied';

export interface RuntimeHostAdmissionEvidence {
  readonly profile?: RuntimeHostInvocationProfile;
  readonly category: RuntimeHostMaterialCategory;
  readonly reasonCode: RuntimeHostAdmissionReasonCode;
  readonly findingCount: number;
}

export type RuntimeHostCommandShapeDecision =
  | {
      readonly decision: 'allow';
      readonly profile: RuntimeHostInvocationProfile;
      readonly pathOperandIndexes: readonly number[];
    }
  | {
      readonly decision: 'block';
      readonly evidence: RuntimeHostAdmissionEvidence;
    };

export interface RuntimeHostCommandCandidate {
  readonly profile: unknown;
  readonly policyVersion: unknown;
  readonly executableBasename: unknown;
  readonly args: unknown;
  readonly stdin: unknown;
  readonly explicitEnvironment: unknown;
  readonly shell: unknown;
  readonly sandboxPresent: boolean;
  readonly sandboxMode?: unknown;
  readonly sandboxProviderNativeTools: unknown;
  readonly executableAdmitted: boolean;
  readonly cwdAdmitted: boolean;
  readonly pathOperandsAdmitted: boolean;
  readonly proxyAuthorityValid: boolean;
}

export interface ParsedRuntimeNetworkUrl {
  readonly protocol: 'http:' | 'https:';
  readonly hostname: string;
  readonly port: number;
  readonly normalizedUrl: string;
  readonly requestPath: string;
}

export type RuntimeNetworkUrlDecision =
  | { readonly decision: 'allow'; readonly target: ParsedRuntimeNetworkUrl }
  | { readonly decision: 'block'; readonly evidence: RuntimeHostAdmissionEvidence };

const MAX_MODEL_LENGTH = 256;
const MAX_PROMPT_LENGTH = 1_000_000;
const MAX_ARGUMENT_LENGTH = 1_000_000;
const ALLOWED_PROFILES: readonly RuntimeHostInvocationProfile[] = [
  'claude_model',
  'claude_version_probe',
  'codex_model',
  'codex_version_probe',
  'ollama_model',
  'ollama_version_probe',
  'curl_public_fetch',
];
const EXPECTED_EXECUTABLE: Record<RuntimeHostInvocationProfile, string> = {
  claude_model: 'claude',
  claude_version_probe: 'claude',
  codex_model: 'codex',
  codex_version_probe: 'codex',
  ollama_model: 'ollama',
  ollama_version_probe: 'ollama',
  curl_public_fetch: 'curl',
};
const ALLOWED_EXPLICIT_ENVIRONMENT: Record<RuntimeHostInvocationProfile, ReadonlySet<string>> = {
  claude_model: new Set(),
  claude_version_probe: new Set(),
  codex_model: new Set(['CODEX_HOME']),
  codex_version_probe: new Set(['CODEX_HOME']),
  ollama_model: new Set(['TERM', 'NO_COLOR', 'OLLAMA_NOHISTORY']),
  ollama_version_probe: new Set(),
  curl_public_fetch: new Set(),
};

function blocked(
  category: RuntimeHostMaterialCategory,
  reasonCode: RuntimeHostAdmissionReasonCode,
  profile?: RuntimeHostInvocationProfile,
  findingCount = 1,
): RuntimeHostCommandShapeDecision {
  return {
    decision: 'block',
    evidence: { profile, category, reasonCode, findingCount },
  };
}

function networkBlocked(
  category: RuntimeHostMaterialCategory,
  reasonCode: RuntimeHostAdmissionReasonCode,
): RuntimeNetworkUrlDecision {
  return {
    decision: 'block',
    evidence: { profile: 'curl_public_fetch', category, reasonCode, findingCount: 1 },
  };
}

function isProfile(value: unknown): value is RuntimeHostInvocationProfile {
  return (
    typeof value === 'string' && ALLOWED_PROFILES.includes(value as RuntimeHostInvocationProfile)
  );
}

function isBoundedText(value: unknown, maxLength: number, allowEmpty = false): value is string {
  return (
    typeof value === 'string' &&
    !value.includes('\0') &&
    value.length <= maxLength &&
    (allowEmpty || value.length > 0)
  );
}

function isModel(value: unknown): value is string {
  return isBoundedText(value, MAX_MODEL_LENGTH) && !value.startsWith('-') && !/[\\/]/.test(value);
}

function stringArguments(value: unknown): readonly string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  if (!value.every(argument => isBoundedText(argument, MAX_ARGUMENT_LENGTH, true))) {
    return undefined;
  }
  return value as readonly string[];
}

function explicitEnvironmentKeys(value: unknown): readonly string[] | undefined {
  if (value === undefined) return [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  try {
    const descriptors = Object.getOwnPropertyDescriptors(value);
    if (Reflect.ownKeys(descriptors).some(key => typeof key !== 'string')) return undefined;
    const keys: string[] = [];
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (!('value' in descriptor) || typeof descriptor.value !== 'string') return undefined;
      if (!isBoundedText(descriptor.value, MAX_ARGUMENT_LENGTH, true)) return undefined;
      keys.push(key);
    }
    return keys;
  } catch {
    return undefined;
  }
}

function inspectClaudeArgs(args: readonly string[]): readonly number[] | undefined {
  const disabled = ['--tools', '', '--safe-mode', '--strict-mcp-config', '--mcp-config', '{}'];
  const text = ['-p', ...disabled];
  if (args.length === text.length && text.every((value, index) => args[index] === value)) {
    return [];
  }
  const stream = [
    '-p',
    '--verbose',
    '--output-format',
    'stream-json',
    '--include-partial-messages',
    ...disabled,
  ];
  if (!stream.every((value, index) => args[index] === value)) return undefined;
  const pathIndexes: number[] = [];
  for (let index = stream.length; index < args.length; index += 2) {
    if (args[index] !== '--add-dir' || !isBoundedText(args[index + 1], MAX_ARGUMENT_LENGTH)) {
      return undefined;
    }
    pathIndexes.push(index + 1);
  }
  return pathIndexes;
}

export function codexReadOnlyModelArguments(input: {
  readonly model: string;
  readonly json: boolean;
  readonly reasoningEffort?: CodexReasoningEffort;
}): readonly string[] {
  return codexModelArguments({
    ...input,
    sandboxMode: 'read-only',
    toolPolicy: {
      webSearch: 'disabled',
      browserFetch: 'disabled',
      shellCommand: 'disabled',
      workspaceEdit: 'disabled',
      providerNativeTools: 'disabled',
    },
  });
}

export interface CodexModelToolPolicy {
  readonly webSearch?: 'disabled' | 'allowed';
  readonly browserFetch?: 'disabled' | 'allowed';
  readonly shellCommand?: 'disabled' | 'readOnly' | 'allowed';
  readonly workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
  readonly providerNativeTools?: 'disabled' | 'allowed';
}

export type CodexReasoningEffort = 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max';

const CODEX_BROWSER_FEATURES = new Set(['browser_use', 'browser_use_external', 'in_app_browser']);
const CODEX_SHELL_FEATURES = new Set(['shell_tool', 'unified_exec', 'shell_snapshot']);

export function codexModelArguments(input: {
  readonly model: string;
  readonly json: boolean;
  readonly sandboxMode: 'read-only' | 'workspace-write';
  readonly toolPolicy: CodexModelToolPolicy;
  readonly reasoningEffort?: CodexReasoningEffort;
}): readonly string[] {
  const nativeToolsAllowed = input.toolPolicy.providerNativeTools === 'allowed';
  const webSearchAllowed = nativeToolsAllowed && input.toolPolicy.webSearch === 'allowed';
  const browserFetchAllowed = nativeToolsAllowed && input.toolPolicy.browserFetch === 'allowed';
  const shellAllowed = nativeToolsAllowed && input.toolPolicy.shellCommand !== 'disabled';
  const disabledFeatures = CODEX_DISABLED_FEATURES.filter(feature => {
    if (feature === 'standalone_web_search' && webSearchAllowed) return false;
    if (CODEX_BROWSER_FEATURES.has(feature) && browserFetchAllowed) return false;
    if (CODEX_SHELL_FEATURES.has(feature) && shellAllowed) return false;
    return true;
  });

  return Object.freeze([
    'exec',
    ...(input.json ? ['--json'] : []),
    '--model',
    input.model,
    '--sandbox',
    input.sandboxMode,
    '--ephemeral',
    '--ignore-user-config',
    '--ignore-rules',
    '--skip-git-repo-check',
    '--strict-config',
    '--color',
    'never',
    ...(webSearchAllowed ? ['--enable', 'standalone_web_search'] : []),
    ...disabledFeatures.flatMap(feature => ['--disable', feature]),
    '--config',
    `web_search="${webSearchAllowed ? 'live' : 'disabled'}"`,
    ...(input.json
      ? [
          '--config',
          'model_reasoning_summary="auto"',
          '--config',
          'hide_agent_reasoning=false',
          ...(input.reasoningEffort
            ? ['--config', `model_reasoning_effort="${input.reasoningEffort}"`]
            : []),
        ]
      : []),
    '-',
  ]);
}

function inspectCodexArgs(
  args: readonly string[],
  candidate?: Pick<RuntimeHostCommandCandidate, 'sandboxMode' | 'sandboxProviderNativeTools'>,
): readonly number[] | undefined {
  const offset = args[1] === '--json' ? 1 : 0;
  const model = args[2 + offset];
  if (
    args[0] !== 'exec' ||
    (offset === 1 && args[1] !== '--json') ||
    args[1 + offset] !== '--model' ||
    !isModel(model)
  ) {
    return undefined;
  }
  const policies: readonly CodexModelToolPolicy[] = [
    ...(['disabled', 'allowed'] as const).flatMap(webSearch =>
      (['disabled', 'allowed'] as const).flatMap(browserFetch =>
        (['disabled', 'readOnly', 'allowed'] as const).flatMap(shellCommand =>
          (['disabled', 'proposalOnly', 'allowed'] as const).map(workspaceEdit => ({
            webSearch,
            browserFetch,
            shellCommand,
            workspaceEdit,
            providerNativeTools: 'allowed' as const,
          })),
        ),
      ),
    ),
    {
      webSearch: 'disabled',
      browserFetch: 'disabled',
      shellCommand: 'disabled',
      workspaceEdit: 'disabled',
      providerNativeTools: 'disabled',
    },
  ];
  const sandboxModes =
    candidate?.sandboxMode === 'workspace_write'
      ? (['workspace-write'] as const)
      : candidate?.sandboxMode === 'read_only' || candidate?.sandboxMode === 'proposal_only'
        ? (['read-only'] as const)
        : (['read-only', 'workspace-write'] as const);
  const nativeToolModes =
    candidate?.sandboxProviderNativeTools === 'disabled'
      ? (['disabled'] as const)
      : candidate?.sandboxProviderNativeTools === 'allowed'
        ? (['allowed'] as const)
        : (['disabled', 'allowed'] as const);
  const admittedNativeToolModes = new Set<'disabled' | 'allowed'>(nativeToolModes);
  const reasoningEffortConfig = args.find(argument =>
    /^model_reasoning_effort="(?:none|minimal|low|medium|high|xhigh|max)"$/.test(argument),
  );
  const reasoningEffort = reasoningEffortConfig?.slice('model_reasoning_effort="'.length, -1) as
    | CodexReasoningEffort
    | undefined;

  const matches = sandboxModes.some(sandboxMode =>
    policies.some(toolPolicy => {
      if (!admittedNativeToolModes.has(toolPolicy.providerNativeTools ?? 'disabled')) return false;
      if (sandboxMode === 'workspace-write' && toolPolicy.workspaceEdit !== 'allowed') return false;
      if (sandboxMode === 'read-only' && toolPolicy.workspaceEdit === 'allowed') return false;
      const expected = codexModelArguments({
        model,
        json: offset === 1,
        sandboxMode,
        toolPolicy,
        ...(reasoningEffort ? { reasoningEffort } : {}),
      });
      return (
        args.length === expected.length && expected.every((value, index) => args[index] === value)
      );
    }),
  );
  return matches ? [] : undefined;
}

function inspectOllamaArgs(args: readonly string[]): readonly number[] | undefined {
  if (
    args.length !== 8 ||
    args[0] !== 'run' ||
    args[1] !== '--nowordwrap' ||
    !/^--think=(low|medium|high)$/.test(args[2] ?? '') ||
    args[3] !== '--experimental=false' ||
    args[4] !== '--experimental-websearch=false' ||
    args[5] !== '--experimental-yolo=false' ||
    !isModel(args[6]) ||
    !isBoundedText(args[7], MAX_PROMPT_LENGTH) ||
    args[7].startsWith('-')
  ) {
    return undefined;
  }
  return [];
}

function inspectVersionProbeArgs(args: readonly string[]): readonly number[] | undefined {
  return args.length === 1 && args[0] === '--version' ? [] : undefined;
}

function inspectCurlArgs(args: readonly string[]): readonly number[] | undefined {
  const fixed = [
    '-L',
    '--max-redirs',
    '5',
    '--silent',
    '--show-error',
    '--max-time',
    '12',
    '--max-filesize',
    '120000',
    '--compressed',
    '--proto',
    '=http,https',
    '--proto-redir',
    '=http,https',
    '--proxy',
  ];
  if (!fixed.every((value, index) => args[index] === value)) return undefined;
  const proxyUrl = args[fixed.length];
  const suffix = [
    '--noproxy',
    '',
    '-H',
    'Accept-Language: ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
    '-A',
    'Collab-Agent/1.0',
  ];
  if (!suffix.every((value, index) => args[fixed.length + 1 + index] === value)) {
    return undefined;
  }
  const targetUrl = args[fixed.length + 1 + suffix.length];
  if (
    args.length !== fixed.length + suffix.length + 2 ||
    !isLoopbackProxyUrl(proxyUrl) ||
    parseRuntimeNetworkUrl(targetUrl).decision !== 'allow'
  ) {
    return undefined;
  }
  return [];
}

function inspectProfileArgs(
  profile: RuntimeHostInvocationProfile,
  args: readonly string[],
  candidate?: RuntimeHostCommandCandidate,
): readonly number[] | undefined {
  switch (profile) {
    case 'claude_model':
      return inspectClaudeArgs(args);
    case 'claude_version_probe':
      return inspectVersionProbeArgs(args);
    case 'codex_model':
      return inspectCodexArgs(args, candidate);
    case 'codex_version_probe':
      return inspectVersionProbeArgs(args);
    case 'ollama_model':
      return inspectOllamaArgs(args);
    case 'ollama_version_probe':
      return inspectVersionProbeArgs(args);
    case 'curl_public_fetch':
      return inspectCurlArgs(args);
  }
}

function validStdin(profile: RuntimeHostInvocationProfile, stdin: unknown): boolean {
  if (profile === 'claude_model' || profile === 'codex_model') {
    return isBoundedText(stdin, MAX_PROMPT_LENGTH, true);
  }
  return stdin === undefined;
}

export function inspectRuntimeHostCommandShape(
  candidate: RuntimeHostCommandCandidate,
): RuntimeHostCommandShapeDecision {
  if (!isProfile(candidate.profile)) {
    return blocked(
      'profile',
      candidate.profile === undefined ? 'missing_material' : 'unsupported_profile',
    );
  }
  const profile = candidate.profile;
  if (candidate.policyVersion !== RUNTIME_HOST_INVOCATION_POLICY_VERSION) {
    return blocked('profile', 'malformed_material', profile);
  }
  if (candidate.shell !== false) {
    return blocked('argument', 'shell_evaluation_denied', profile);
  }
  if (!candidate.sandboxPresent) {
    return blocked('sandbox', 'sandbox_required', profile);
  }
  if (
    (profile === 'claude_version_probe' ||
      profile === 'codex_version_probe' ||
      profile === 'ollama_version_probe') &&
    candidate.sandboxProviderNativeTools !== 'disabled'
  ) {
    return blocked('argument', 'provider_capability_denied', profile);
  }
  if (candidate.executableBasename !== EXPECTED_EXECUTABLE[profile]) {
    return blocked('executable', 'unexpected_executable', profile);
  }
  if (!candidate.executableAdmitted) {
    return blocked('executable', 'path_not_admitted', profile);
  }
  if (!candidate.cwdAdmitted) {
    return blocked('cwd', 'path_not_admitted', profile);
  }
  if (!candidate.pathOperandsAdmitted) {
    return blocked('path', 'path_not_admitted', profile);
  }

  const args = stringArguments(candidate.args);
  if (!args) return blocked('argument', 'malformed_material', profile);
  const pathOperandIndexes = inspectProfileArgs(profile, args, candidate);
  if (!pathOperandIndexes) {
    return blocked('argument', 'unknown_argument_shape', profile);
  }
  if (!validStdin(profile, candidate.stdin)) {
    return blocked('stdin', 'invalid_stdin', profile);
  }
  if (
    (profile === 'claude_version_probe' || profile === 'ollama_version_probe') &&
    candidate.explicitEnvironment !== undefined
  ) {
    return blocked('environment', 'invalid_environment', profile);
  }

  const environmentKeys = explicitEnvironmentKeys(candidate.explicitEnvironment);
  if (
    !environmentKeys ||
    environmentKeys.some(key => !ALLOWED_EXPLICIT_ENVIRONMENT[profile].has(key))
  ) {
    return blocked('environment', 'invalid_environment', profile);
  }
  if (
    (profile === 'codex_model' || profile === 'codex_version_probe') &&
    (environmentKeys.length !== 1 || environmentKeys[0] !== 'CODEX_HOME')
  ) {
    return blocked('environment', 'invalid_environment', profile);
  }
  if (profile === 'curl_public_fetch' && !candidate.proxyAuthorityValid) {
    return blocked('proxy', 'proxy_authority_denied', profile);
  }

  return { decision: 'allow', profile, pathOperandIndexes };
}

export function runtimeHostPathOperandIndexes(
  profile: RuntimeHostInvocationProfile,
  args: readonly string[],
): readonly number[] | undefined {
  return inspectProfileArgs(profile, args);
}

export function parseRuntimeNetworkUrl(value: unknown): RuntimeNetworkUrlDecision {
  if (!isBoundedText(value, MAX_ARGUMENT_LENGTH)) {
    return networkBlocked('url', 'malformed_material');
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return networkBlocked('url', 'unsupported_url');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return networkBlocked('url', 'unsupported_url');
  }
  if (parsed.username || parsed.password) {
    return networkBlocked('url', 'url_credentials_denied');
  }
  if (!parsed.hostname || isLocalHostname(parsed.hostname)) {
    return networkBlocked('url', 'local_hostname_denied');
  }
  const explicitPort = parsed.port ? Number(parsed.port) : undefined;
  if (
    explicitPort !== undefined &&
    (!Number.isInteger(explicitPort) || explicitPort < 1 || explicitPort > 65535)
  ) {
    return networkBlocked('url', 'unsupported_url');
  }
  parsed.hash = '';
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return {
    decision: 'allow',
    target: {
      protocol: parsed.protocol,
      hostname,
      port: explicitPort ?? (parsed.protocol === 'https:' ? 443 : 80),
      normalizedUrl: parsed.toString(),
      requestPath: `${parsed.pathname}${parsed.search}`,
    },
  };
}

export function isLoopbackProxyUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === '[::1]') &&
      Boolean(parsed.port) &&
      parsed.username === '' &&
      parsed.password === '' &&
      parsed.pathname === '/' &&
      parsed.search === '' &&
      parsed.hash === ''
    );
  } catch {
    return false;
  }
}

export function isLocalHostname(hostname: string): boolean {
  const normalized = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');
  if (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized.endsWith('.local') ||
    normalized.endsWith('.internal')
  ) {
    return true;
  }
  return (
    !normalized.includes('.') && parseIpv4(normalized) === undefined && !normalized.includes(':')
  );
}

function parseIpv4(value: string): readonly number[] | undefined {
  const parts = value.split('.');
  if (parts.length !== 4) return undefined;
  const parsed = parts.map(part => Number(part));
  if (
    parsed.some(
      (part, index) =>
        !/^(0|[1-9]\d{0,2})$/.test(parts[index] ?? '') ||
        !Number.isInteger(part) ||
        part < 0 ||
        part > 255,
    )
  ) {
    return undefined;
  }
  return parsed;
}

function ipv4Value(parts: readonly number[]): number {
  return (
    (((parts[0] ?? 0) << 24) |
      ((parts[1] ?? 0) << 16) |
      ((parts[2] ?? 0) << 8) |
      (parts[3] ?? 0)) >>>
    0
  );
}

function ipv4InCidr(
  parts: readonly number[],
  base: readonly number[],
  prefixLength: number,
): boolean {
  const mask = prefixLength === 0 ? 0 : (0xffffffff << (32 - prefixLength)) >>> 0;
  return (ipv4Value(parts) & mask) === (ipv4Value(base) & mask);
}

const NON_GLOBAL_IPV4_RANGES: readonly [readonly number[], number][] = [
  [[0, 0, 0, 0], 8],
  [[10, 0, 0, 0], 8],
  [[100, 64, 0, 0], 10],
  [[127, 0, 0, 0], 8],
  [[169, 254, 0, 0], 16],
  [[172, 16, 0, 0], 12],
  [[192, 0, 0, 0], 24],
  [[192, 0, 2, 0], 24],
  [[192, 88, 99, 0], 24],
  [[192, 168, 0, 0], 16],
  [[198, 18, 0, 0], 15],
  [[198, 51, 100, 0], 24],
  [[203, 0, 113, 0], 24],
  [[224, 0, 0, 0], 4],
  [[240, 0, 0, 0], 4],
];

function ipv4IsGlobal(parts: readonly number[]): boolean {
  return !NON_GLOBAL_IPV4_RANGES.some(([base, prefixLength]) =>
    ipv4InCidr(parts, base, prefixLength),
  );
}

function parseIpv6(value: string): readonly number[] | undefined {
  if (!value || value.includes('%') || value.includes(':::')) return undefined;
  const doubleColon = value.indexOf('::');
  if (doubleColon !== -1 && doubleColon !== value.lastIndexOf('::')) return undefined;

  let normalized = value;
  const dottedTail = normalized.match(/(?:^|:)(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  if (dottedTail) {
    const ipv4 = parseIpv4(dottedTail);
    if (!ipv4) return undefined;
    const high = ((ipv4[0] ?? 0) << 8) | (ipv4[1] ?? 0);
    const low = ((ipv4[2] ?? 0) << 8) | (ipv4[3] ?? 0);
    normalized =
      normalized.slice(0, -dottedTail.length) + `${high.toString(16)}:${low.toString(16)}`;
  }

  const halves = normalized.split('::');
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const validHextet = (part: string) => /^[0-9a-f]{1,4}$/i.test(part);
  if (!left.every(validHextet) || !right.every(validHextet)) return undefined;
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) {
    return undefined;
  }
  const parts = [...left, ...Array.from({ length: missing }, () => '0'), ...right].map(part =>
    Number.parseInt(part, 16),
  );
  return parts.length === 8 ? parts : undefined;
}

function ipv6Value(parts: readonly number[]): bigint {
  return parts.reduce((value, part) => (value << 16n) | BigInt(part), 0n);
}

function ipv6InCidr(value: bigint, base: bigint, prefixLength: number): boolean {
  const shift = BigInt(128 - prefixLength);
  return value >> shift === base >> shift;
}

function ipv6Base(value: string): bigint {
  const parsed = parseIpv6(value);
  return parsed ? ipv6Value(parsed) : 0n;
}

const IPV6_MAPPED_IPV4_BASE = ipv6Base('::ffff:0:0');
const NON_GLOBAL_IPV6_RANGES: readonly [bigint, number][] = [
  [ipv6Base('::'), 128],
  [ipv6Base('::1'), 128],
  [ipv6Base('100::'), 64],
  [ipv6Base('2001::'), 23],
  [ipv6Base('2001:db8::'), 32],
  [ipv6Base('2002::'), 16],
  [ipv6Base('2620:4f:8000::'), 48],
  [ipv6Base('3fff::'), 20],
  [ipv6Base('fc00::'), 7],
  [ipv6Base('fe80::'), 10],
  [ipv6Base('ff00::'), 8],
];

export function runtimeNetworkAddressIdentity(
  address: unknown,
  family: unknown,
): string | undefined {
  if (typeof address !== 'string' || (family !== 4 && family !== 6)) return undefined;
  const normalized = address.toLowerCase();
  if (family === 4) {
    const parts = parseIpv4(normalized);
    return parts ? `4:${parts.join('.')}` : undefined;
  }
  const parts = parseIpv6(normalized);
  return parts ? `6:${ipv6Value(parts).toString(16).padStart(32, '0')}` : undefined;
}

export function isGloballyRoutableAddress(address: unknown, family: unknown): boolean {
  if (typeof address !== 'string' || (family !== 4 && family !== 6)) return false;
  const normalized = address.toLowerCase();
  if (family === 4) {
    const parts = parseIpv4(normalized);
    return parts ? ipv4IsGlobal(parts) : false;
  }

  const parts = parseIpv6(normalized);
  if (!parts) return false;
  const value = ipv6Value(parts);
  if (ipv6InCidr(value, IPV6_MAPPED_IPV4_BASE, 96)) {
    const mapped = [
      Number((value >> 24n) & 0xffn),
      Number((value >> 16n) & 0xffn),
      Number((value >> 8n) & 0xffn),
      Number(value & 0xffn),
    ];
    return ipv4IsGlobal(mapped);
  }
  if (!ipv6InCidr(value, ipv6Base('2000::'), 3)) return false;
  return !NON_GLOBAL_IPV6_RANGES.some(([base, prefixLength]) =>
    ipv6InCidr(value, base, prefixLength),
  );
}
