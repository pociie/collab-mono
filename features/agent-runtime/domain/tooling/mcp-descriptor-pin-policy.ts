export interface McpDescriptorCapabilitySnapshot {
  readonly requiresConsent?: boolean;
  readonly descriptorHash?: string;
  readonly approvedDescriptorHash?: string;
  readonly source?: string;
  readonly approvedSource?: string;
  readonly version?: string;
  readonly approvedVersion?: string;
}

export interface McpDescriptorPinSubject {
  readonly requiresApproval?: boolean;
  readonly capabilitySnapshot?: McpDescriptorCapabilitySnapshot;
}

export interface McpDescriptorPinDecisionSnapshot {
  readonly changedPins: readonly string[];
  readonly requiresApproval: boolean;
  readonly reason: string;
}

export class McpDescriptorPinDecision {
  private constructor(private readonly value: McpDescriptorPinDecisionSnapshot) {}

  static from(input: {
    readonly changedPins: readonly string[];
    readonly requiresApproval: boolean;
  }): McpDescriptorPinDecision {
    const changedPins = [...input.changedPins];
    return new McpDescriptorPinDecision({
      changedPins,
      requiresApproval: input.requiresApproval,
      reason: changedPins.length > 0
        ? `선택된 MCP descriptor pin이 변경되어 재승인이 필요합니다: ${changedPins.join(', ')}`
        : '선택된 agent 설정에 연결된 MCP server ref입니다.',
    });
  }

  changedPins(): readonly string[] {
    return [...this.value.changedPins];
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  reason(): string {
    return this.value.reason;
  }

  snapshot(): McpDescriptorPinDecisionSnapshot {
    return {
      ...this.value,
      changedPins: this.changedPins(),
    };
  }
}

export interface McpDescriptorPinApproval {
  decision?(mcp: McpDescriptorPinSubject): McpDescriptorPinDecision;
  changedPins(mcp: McpDescriptorPinSubject): string[];
  requiresApproval(mcp: McpDescriptorPinSubject): boolean;
}

export class McpDescriptorPinPolicy implements McpDescriptorPinApproval {
  decision(mcp: McpDescriptorPinSubject): McpDescriptorPinDecision {
    const changedPins = this.changedPins(mcp);
    return McpDescriptorPinDecision.from({
      changedPins,
      requiresApproval: Boolean(
        mcp.requiresApproval ||
        mcp.capabilitySnapshot?.requiresConsent ||
        changedPins.length > 0,
      ),
    });
  }

  changedPins(mcp: McpDescriptorPinSubject): string[] {
    const snapshot = mcp.capabilitySnapshot;
    if (!snapshot) return [];
    const changed: string[] = [];
    if (
      snapshot.descriptorHash &&
      snapshot.approvedDescriptorHash &&
      snapshot.descriptorHash !== snapshot.approvedDescriptorHash
    ) {
      changed.push('descriptorHash');
    }
    if (snapshot.source && snapshot.approvedSource && snapshot.source !== snapshot.approvedSource) {
      changed.push('source');
    }
    if (snapshot.version && snapshot.approvedVersion && snapshot.version !== snapshot.approvedVersion) {
      changed.push('version');
    }
    return changed;
  }

  requiresApproval(mcp: McpDescriptorPinSubject): boolean {
    return this.decision(mcp).requiresApproval();
  }
}
