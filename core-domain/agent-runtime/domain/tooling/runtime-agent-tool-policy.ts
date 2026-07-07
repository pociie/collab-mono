export type RuntimeAgentToolExecutionProfile = 'strict' | 'guided' | 'loosePersonal';

export interface RuntimeAgentToolPolicy {
  readonly executionProfile?: RuntimeAgentToolExecutionProfile;
  readonly webSearch?: 'disabled' | 'allowed';
  readonly browserFetch?: 'disabled' | 'allowed';
  readonly fileRead?: 'disabled' | 'workspaceOnly' | 'allowedRoots';
  readonly shellCommand?: 'disabled' | 'readOnly' | 'allowed';
  readonly workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
  readonly providerNativeTools?: 'disabled' | 'allowed';
  readonly approvedRoots?: readonly string[];
  readonly blockedPatterns?: readonly string[];
}

export type ResolvedRuntimeAgentToolPolicy = Required<RuntimeAgentToolPolicy>;

export const DEFAULT_RUNTIME_AGENT_TOOL_POLICY: ResolvedRuntimeAgentToolPolicy = {
  executionProfile: 'guided',
  webSearch: 'allowed',
  browserFetch: 'allowed',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
  approvedRoots: [],
  blockedPatterns: [
    '**/.env',
    '**/.env.*',
    '**/secrets/**',
    '**/.ssh/**',
    '**/*token*',
  ],
};

const PROFILE_DEFAULTS: Record<RuntimeAgentToolExecutionProfile, ResolvedRuntimeAgentToolPolicy> = {
  strict: {
    ...DEFAULT_RUNTIME_AGENT_TOOL_POLICY,
    executionProfile: 'strict',
    webSearch: 'allowed',
    browserFetch: 'allowed',
    fileRead: 'workspaceOnly',
    shellCommand: 'disabled',
    workspaceEdit: 'proposalOnly',
    providerNativeTools: 'disabled',
  },
  guided: DEFAULT_RUNTIME_AGENT_TOOL_POLICY,
  loosePersonal: {
    ...DEFAULT_RUNTIME_AGENT_TOOL_POLICY,
    executionProfile: 'loosePersonal',
    webSearch: 'allowed',
    browserFetch: 'allowed',
    fileRead: 'workspaceOnly',
    shellCommand: 'readOnly',
    workspaceEdit: 'proposalOnly',
    providerNativeTools: 'allowed',
  },
};

export class RuntimeAgentToolPolicyResolution {
  private constructor(private readonly resolved: ResolvedRuntimeAgentToolPolicy) {}

  static from(policy: RuntimeAgentToolPolicy | undefined): RuntimeAgentToolPolicyResolution {
    const profile = policy?.executionProfile ?? DEFAULT_RUNTIME_AGENT_TOOL_POLICY.executionProfile;
    const base = RuntimeAgentToolPolicyResolution.profileDefaultsFor(profile);
    const resolved = {
      ...base,
      ...policy,
      executionProfile: profile,
    };

    return new RuntimeAgentToolPolicyResolution(
      RuntimeAgentToolPolicyResolution.normalizeGuidedBrowserFetch({
        policy,
        profile,
        resolved,
      }),
    );
  }

  policy(): ResolvedRuntimeAgentToolPolicy {
    return {
      ...this.resolved,
      approvedRoots: [...this.resolved.approvedRoots],
      blockedPatterns: [...this.resolved.blockedPatterns],
    };
  }

  private static normalizeGuidedBrowserFetch(input: {
    readonly policy: RuntimeAgentToolPolicy | undefined;
    readonly profile: RuntimeAgentToolExecutionProfile;
    readonly resolved: ResolvedRuntimeAgentToolPolicy;
  }): ResolvedRuntimeAgentToolPolicy {
    if (!RuntimeAgentToolPolicyResolution.shouldKeepGuidedBrowserFetchEnabled(input)) {
      return input.resolved;
    }

    return {
      ...input.resolved,
      browserFetch: 'allowed',
    };
  }

  private static profileDefaultsFor(
    profile: RuntimeAgentToolExecutionProfile,
  ): ResolvedRuntimeAgentToolPolicy {
    return PROFILE_DEFAULTS[profile] ?? DEFAULT_RUNTIME_AGENT_TOOL_POLICY;
  }

  private static shouldKeepGuidedBrowserFetchEnabled(input: {
    readonly policy: RuntimeAgentToolPolicy | undefined;
    readonly profile: RuntimeAgentToolExecutionProfile;
  }): boolean {
    return input.profile === 'guided' && input.policy?.browserFetch === 'disabled';
  }
}

export class RuntimeAgentToolPolicyInstruction {
  private readonly resolved: ResolvedRuntimeAgentToolPolicy;

  private constructor(policy: RuntimeAgentToolPolicy | undefined) {
    this.resolved = RuntimeAgentToolPolicyResolution.from(policy).policy();
  }

  static fromPolicy(policy: RuntimeAgentToolPolicy | undefined): RuntimeAgentToolPolicyInstruction {
    return new RuntimeAgentToolPolicyInstruction(policy);
  }

  text(): string {
    return [
      'Collab Agent Runtime tool policy:',
      policyLine('Execution profile', this.resolved.executionProfile),
      policyLine('Web context', this.webContextDescription()),
      policyLine('Browser context', this.browserContextDescription()),
      policyLine('Local file context', this.localFileContextDescription()),
      policyLine('Shell inspection', this.shellInspectionDescription()),
      policyLine('Workspace edits', this.workspaceEditDescription()),
      policyLine('Provider native tools', this.providerNativeToolsDescription()),
      'Use any [Collab Local Tool Result] blocks in the user context as authoritative tool output for this turn.',
      'Do not ask for or invoke provider-specific tools such as Claude Code WebFetch for the same URL when a Collab Local Tool Result is already present.',
      'If Collab Runtime reports that a tool result is partial or failed, explain the limitation and continue with the available context instead of claiming that browser/tool permission was not approved.',
    ].join('\n');
  }

  private webContextDescription(): string {
    return this.allowsWebSearch()
      ? 'Collab Runtime may prefetch public web context with locally installed tools before the model response is generated'
      : 'disabled';
  }

  private browserContextDescription(): string {
    return this.allowsBrowserFetch()
      ? 'Collab Runtime may use browser/snapshot fetch only when the planner detects a rendered-page need or the user explicitly asks for browser rendering'
      : 'disabled';
  }

  private localFileContextDescription(): string {
    if (this.readsWorkspaceFiles()) {
      return 'Collab Runtime may read attached workspace files and approved workspace roots only';
    }

    if (this.readsApprovedRoots()) {
      return 'Collab Runtime may read explicitly approved local context roots only';
    }

    return 'disabled';
  }

  private shellInspectionDescription(): string {
    if (this.allowsReadOnlyShellInspection()) {
      return 'read-only inspection may be performed by Collab Runtime when implemented for the selected request';
    }

    if (this.allowsShellCommands()) {
      return 'local shell tools are available through Collab Runtime policy gates when implemented for the selected request';
    }

    return 'disabled';
  }

  private workspaceEditDescription(): string {
    if (this.proposesWorkspaceEdits()) {
      return 'propose changes in text; do not assume direct file writes';
    }

    if (this.allowsWorkspaceEdits()) {
      return 'workspace edits may be performed only through Collab Runtime edit tools when implemented';
    }

    return 'disabled';
  }

  private providerNativeToolsDescription(): string {
    return this.allowsProviderNativeTools()
      ? 'allowed only when the selected provider adapter has explicit permission configuration for this workspace'
      : 'disabled; do not invoke provider-specific WebFetch, Bash, Read, Edit, or browser tools';
  }

  private allowsWebSearch(): boolean {
    return this.resolved.webSearch === 'allowed';
  }

  private allowsBrowserFetch(): boolean {
    return this.resolved.browserFetch === 'allowed';
  }

  private readsWorkspaceFiles(): boolean {
    return this.resolved.fileRead === 'workspaceOnly';
  }

  private readsApprovedRoots(): boolean {
    return this.resolved.fileRead === 'allowedRoots';
  }

  private allowsReadOnlyShellInspection(): boolean {
    return this.resolved.shellCommand === 'readOnly';
  }

  private allowsShellCommands(): boolean {
    return this.resolved.shellCommand === 'allowed';
  }

  private proposesWorkspaceEdits(): boolean {
    return this.resolved.workspaceEdit === 'proposalOnly';
  }

  private allowsWorkspaceEdits(): boolean {
    return this.resolved.workspaceEdit === 'allowed';
  }

  private allowsProviderNativeTools(): boolean {
    return this.resolved.providerNativeTools === 'allowed';
  }
}

function policyLine(label: string, value: string): string {
  return `- ${label}: ${value}`;
}
