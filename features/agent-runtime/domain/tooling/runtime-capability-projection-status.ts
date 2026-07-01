export type RuntimeCapabilityProjectionStatusValue =
  | 'enabled'
  | 'requires_approval'
  | 'blocked';

export interface RuntimeCapabilityProjectionApprovalDescriptorSnapshot {
  readonly serverName: string;
  readonly reason: string;
  readonly descriptorHash?: string;
  readonly approvedDescriptorHash?: string;
  readonly source?: string;
  readonly approvedSource?: string;
  readonly version?: string;
  readonly approvedVersion?: string;
}

export class RuntimeCapabilityProjectionStatus {
  private constructor(private readonly value: RuntimeCapabilityProjectionStatusValue) {}

  static fromDecision(
    itemStatus: string,
    requiresApproval = false,
  ): RuntimeCapabilityProjectionStatus {
    if (RuntimeCapabilityProjectionStatus.blocksProjection(itemStatus)) {
      return new RuntimeCapabilityProjectionStatus('blocked');
    }

    if (requiresApproval || itemStatus === 'requires_approval') {
      return new RuntimeCapabilityProjectionStatus('requires_approval');
    }

    return new RuntimeCapabilityProjectionStatus('enabled');
  }

  static fromSnapshot(
    status: RuntimeCapabilityProjectionStatusValue,
  ): RuntimeCapabilityProjectionStatus {
    return new RuntimeCapabilityProjectionStatus(status);
  }

  isEnabled(): boolean {
    return this.value === 'enabled';
  }

  requiresApproval(): boolean {
    return this.value === 'requires_approval';
  }

  isBlocked(): boolean {
    return this.value === 'blocked';
  }

  accessFor(input: {
    readonly tools?: readonly string[];
    readonly resources?: readonly string[];
    readonly prompts?: readonly string[];
  }): RuntimeCapabilityProjectionAccess {
    return RuntimeCapabilityProjectionAccess.from({
      status: this,
      tools: input.tools,
      resources: input.resources,
      prompts: input.prompts,
    });
  }

  approvalDescriptorFor(
    input: RuntimeCapabilityProjectionApprovalDescriptorSnapshot,
  ): RuntimeCapabilityProjectionApprovalDescriptorSnapshot | undefined {
    if (!this.requiresApproval()) {
      return undefined;
    }

    return { ...input };
  }

  toSnapshot(): RuntimeCapabilityProjectionStatusValue {
    return this.value;
  }

  toString(): RuntimeCapabilityProjectionStatusValue {
    return this.value;
  }

  private static blocksProjection(itemStatus: string): boolean {
    return itemStatus === 'blocked' ||
      itemStatus === 'blocked_by_policy' ||
      itemStatus === 'failed';
  }
}

export interface RuntimeCapabilityProjectionAccessSnapshot {
  readonly allowedTools?: readonly string[];
  readonly blockedTools?: readonly string[];
  readonly resources?: readonly string[];
  readonly prompts?: readonly string[];
}

export class RuntimeCapabilityProjectionAccess {
  private constructor(private readonly value: RuntimeCapabilityProjectionAccessSnapshot) {}

  static from(input: {
    readonly status: RuntimeCapabilityProjectionStatus;
    readonly tools?: readonly string[];
    readonly resources?: readonly string[];
    readonly prompts?: readonly string[];
  }): RuntimeCapabilityProjectionAccess {
    if (input.status.isEnabled()) {
      return new RuntimeCapabilityProjectionAccess({
        allowedTools: copy(input.tools),
        blockedTools: [],
        resources: copy(input.resources),
        prompts: copy(input.prompts),
      });
    }

    return new RuntimeCapabilityProjectionAccess({
      allowedTools: [],
      blockedTools: copy(input.tools),
      resources: [],
      prompts: [],
    });
  }

  allowedTools(): readonly string[] | undefined {
    return copy(this.value.allowedTools);
  }

  blockedTools(): readonly string[] | undefined {
    return copy(this.value.blockedTools);
  }

  resources(): readonly string[] | undefined {
    return copy(this.value.resources);
  }

  prompts(): readonly string[] | undefined {
    return copy(this.value.prompts);
  }

  snapshot(): RuntimeCapabilityProjectionAccessSnapshot {
    return {
      allowedTools: copy(this.value.allowedTools),
      blockedTools: copy(this.value.blockedTools),
      resources: copy(this.value.resources),
      prompts: copy(this.value.prompts),
    };
  }
}

export interface RuntimeMcpProjectionIdentitySnapshot {
  readonly name: string;
  readonly serverName?: string;
}

export class RuntimeMcpProjectionIdentity {
  private constructor(private readonly value: RuntimeMcpProjectionIdentitySnapshot) {}

  static from(input: RuntimeMcpProjectionIdentitySnapshot): RuntimeMcpProjectionIdentity {
    return new RuntimeMcpProjectionIdentity({
      name: input.name,
      serverName: input.serverName,
    });
  }

  serverName(): string {
    return this.value.serverName ?? this.value.name;
  }

  matches(serverName: string): boolean {
    return this.serverName() === serverName || this.value.name === serverName;
  }

  snapshot(): RuntimeMcpProjectionIdentitySnapshot {
    return { ...this.value };
  }
}

export interface RuntimeSkillProjectionInstructionSource {
  readonly name: string;
  readonly status: string;
  readonly loadMode?: string;
  readonly descriptorPath?: string;
}

export class RuntimeSkillProjectionInstruction {
  private constructor(private readonly source: RuntimeSkillProjectionInstructionSource) {}

  static from(source: RuntimeSkillProjectionInstructionSource): RuntimeSkillProjectionInstruction {
    return new RuntimeSkillProjectionInstruction({
      name: source.name,
      status: source.status,
      loadMode: source.loadMode,
      descriptorPath: source.descriptorPath,
    });
  }

  line(): string {
    return `- ${this.source.name}: ${this.source.status}${this.loadModeSegment()}${this.descriptorPathSegment()}`;
  }

  sourceSnapshot(): RuntimeSkillProjectionInstructionSource {
    return { ...this.source };
  }

  private loadModeSegment(): string {
    if (!this.source.loadMode) {
      return '';
    }

    return `, ${this.source.loadMode}`;
  }

  private descriptorPathSegment(): string {
    if (!this.source.descriptorPath) {
      return '';
    }

    return `, ${this.source.descriptorPath}`;
  }
}

export interface RuntimeMcpProjectionInstructionSource {
  readonly serverName: string;
  readonly status: string;
  readonly allowedTools?: readonly string[];
  readonly requiresApproval?: boolean;
  readonly approvalDescriptor?: {
    readonly descriptorHash?: string;
  };
}

export class RuntimeMcpProjectionInstruction {
  private constructor(private readonly source: RuntimeMcpProjectionInstructionSource) {}

  static from(source: RuntimeMcpProjectionInstructionSource): RuntimeMcpProjectionInstruction {
    return new RuntimeMcpProjectionInstruction({
      serverName: source.serverName,
      status: source.status,
      allowedTools: copy(source.allowedTools),
      requiresApproval: source.requiresApproval,
      approvalDescriptor: source.approvalDescriptor ? { ...source.approvalDescriptor } : undefined,
    });
  }

  line(): string {
    return `- ${this.source.serverName}: ${this.source.status}${this.toolsSegment()}${this.approvalSegment()}`;
  }

  sourceSnapshot(): RuntimeMcpProjectionInstructionSource {
    return {
      ...this.source,
      allowedTools: copy(this.source.allowedTools),
      approvalDescriptor: this.source.approvalDescriptor ? { ...this.source.approvalDescriptor } : undefined,
    };
  }

  private toolsSegment(): string {
    if (!this.source.allowedTools?.length) {
      return '';
    }

    return ` tools=[${this.source.allowedTools.join(', ')}]`;
  }

  private approvalSegment(): string {
    if (!this.source.requiresApproval) {
      return '';
    }

    return ` approval=${this.source.approvalDescriptor?.descriptorHash ?? 'required'}`;
  }
}

export interface RuntimeNativeToolProjectionInstructionSource {
  readonly capability: string;
  readonly status: string;
}

export class RuntimeNativeToolProjectionInstruction {
  private constructor(private readonly source: RuntimeNativeToolProjectionInstructionSource) {}

  static from(source: RuntimeNativeToolProjectionInstructionSource): RuntimeNativeToolProjectionInstruction {
    return new RuntimeNativeToolProjectionInstruction({
      capability: source.capability,
      status: source.status,
    });
  }

  line(): string {
    return `- ${this.source.capability}: ${this.source.status}`;
  }

  sourceSnapshot(): RuntimeNativeToolProjectionInstructionSource {
    return { ...this.source };
  }
}

export interface RuntimeToolProjectionInstructionManifestSource {
  readonly surface: string;
  readonly agentId?: string;
  readonly skills?: readonly RuntimeSkillProjectionInstructionSource[];
  readonly mcps?: readonly RuntimeMcpProjectionInstructionSource[];
  readonly nativeTools?: readonly RuntimeNativeToolProjectionInstructionSource[];
  readonly requiredApprovals?: readonly string[];
}

export class RuntimeToolProjectionInstructionManifest {
  private readonly source: Required<Omit<RuntimeToolProjectionInstructionManifestSource, 'agentId'>> & {
    readonly agentId?: string;
  };

  private constructor(source: RuntimeToolProjectionInstructionManifestSource) {
    this.source = {
      surface: source.surface,
      agentId: source.agentId,
      skills: (source.skills ?? []).map(skill => RuntimeSkillProjectionInstruction.from(skill).sourceSnapshot()),
      mcps: (source.mcps ?? []).map(mcp => RuntimeMcpProjectionInstruction.from(mcp).sourceSnapshot()),
      nativeTools: (source.nativeTools ?? []).map(tool =>
        RuntimeNativeToolProjectionInstruction.from(tool).sourceSnapshot(),
      ),
      requiredApprovals: [...(source.requiredApprovals ?? [])],
    };
  }

  static from(source: RuntimeToolProjectionInstructionManifestSource): RuntimeToolProjectionInstructionManifest {
    return new RuntimeToolProjectionInstructionManifest(source);
  }

  text(): string {
    return [
      'Collab Runtime tool projection:',
      `- Surface: ${this.source.surface}`,
      `- Agent: ${this.source.agentId ?? '(dynamic)'}`,
      'Skills selected for this agent/handoff:',
      this.skillLines(),
      'MCP servers selected for this agent/handoff:',
      this.mcpLines(),
      'Provider/CLI native tools selected by policy:',
      this.nativeToolLines(),
      `Required approvals: ${this.requiredApprovalsLabel()}`,
      '- Use only enabled skills/MCP/native tools for this turn.',
      '- MCP entries marked requires_approval are descriptor-pinned but must not be called until the approval flow resolves.',
    ].join('\n');
  }

  private skillLines(): string {
    return RuntimeToolProjectionInstructionManifest.section(
      this.source.skills.map(skill => RuntimeSkillProjectionInstruction.from(skill).line()),
    );
  }

  private mcpLines(): string {
    return RuntimeToolProjectionInstructionManifest.section(
      this.source.mcps.map(mcp => RuntimeMcpProjectionInstruction.from(mcp).line()),
    );
  }

  private nativeToolLines(): string {
    return RuntimeToolProjectionInstructionManifest.section(
      this.source.nativeTools.map(tool => RuntimeNativeToolProjectionInstruction.from(tool).line()),
    );
  }

  private requiredApprovalsLabel(): string {
    if (this.source.requiredApprovals.length === 0) {
      return '(none)';
    }

    return this.source.requiredApprovals.join(', ');
  }

  private static section(lines: readonly string[]): string {
    if (lines.length === 0) {
      return '- (none)';
    }

    return lines.join('\n');
  }
}

function copy<T>(items: readonly T[] | undefined): readonly T[] | undefined {
  return items ? [...items] : undefined;
}
