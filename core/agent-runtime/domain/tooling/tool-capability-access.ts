import type {
  RuntimeNamedCapabilityRef,
  RuntimeToolCapabilityRef,
  SelectedToolCapabilities,
  ToolCapabilityDecisionStatus,
  ToolCapabilitySetSnapshot,
} from './tool-capability-set.js';

export interface ToolCapabilityAccessInput {
  readonly snapshot: ToolCapabilitySetSnapshot;
  readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
  readonly handoffNeedsApproval?: boolean;
}

export interface ToolCapabilityHandoffApprovalSource {
  requiresApproval(): boolean;
}

export interface ToolCapabilityAccessSnapshot {
  readonly selectedCapabilities: SelectedToolCapabilities;
  readonly blockedToolCapabilities: readonly string[];
  readonly requiredApprovals: readonly string[];
}

export interface ToolCapabilityHandoffSelectionSource {
  selectedCapabilities(): SelectedToolCapabilities;
}

export interface ToolCapabilityDecisionSnapshot {
  readonly status: ToolCapabilityDecisionStatus;
  readonly participatesInSelection: boolean;
  readonly blocksToolCapability: boolean;
  readonly requiresApproval: boolean;
}

export class ToolCapabilityDecision {
  private constructor(private readonly statusValue: ToolCapabilityDecisionStatus) {}

  static from(status: ToolCapabilityDecisionStatus): ToolCapabilityDecision {
    return new ToolCapabilityDecision(status);
  }

  participatesInSelection(): boolean {
    return this.statusValue !== 'blocked_by_policy';
  }

  blocksToolCapability(): boolean {
    return this.statusValue === 'blocked_by_policy' || this.statusValue === 'blocked';
  }

  requiresApproval(): boolean {
    return this.statusValue === 'requires_approval';
  }

  snapshot(): ToolCapabilityDecisionSnapshot {
    return {
      status: this.statusValue,
      participatesInSelection: this.participatesInSelection(),
      blocksToolCapability: this.blocksToolCapability(),
      requiresApproval: this.requiresApproval(),
    };
  }
}

export class ToolCapabilityAccess {
  private constructor(private readonly value: ToolCapabilityAccessSnapshot) {}

  static from(input: ToolCapabilityAccessInput): ToolCapabilityAccess {
    return new ToolCapabilityAccess({
      selectedCapabilities: {
        skills: selectedNames(input.snapshot.skills),
        mcps: selectedNames(input.snapshot.mcps),
        assistantHooks: selectedNames(input.snapshot.assistantHooks),
        runtimePolicyHooks: selectedNames(input.snapshot.runtimePolicyHooks),
        tools: input.snapshot.tools
          .filter(item => ToolCapabilityDecision.from(item.status).participatesInSelection())
          .map(item => item.capability),
      },
      blockedToolCapabilities: input.snapshot.tools
        .filter(item => ToolCapabilityDecision.from(item.status).blocksToolCapability())
        .map(item => item.capability),
      requiredApprovals: [
        ...approvalRequiredTools(input.snapshot.tools),
        ...approvalRequiredNames('mcp', input.snapshot.mcps),
        ...approvalRequiredNames('assistant_hook', input.snapshot.assistantHooks),
        ...(handoffRequiresApproval(input) ? ['handoff'] : []),
      ],
    });
  }

  selectedCapabilities(): SelectedToolCapabilities {
    return cloneSelectedCapabilities(this.value.selectedCapabilities);
  }

  blockedToolCapabilities(): readonly string[] {
    return [...this.value.blockedToolCapabilities];
  }

  requiredApprovals(): readonly string[] {
    return [...this.value.requiredApprovals];
  }

  snapshot(): ToolCapabilityAccessSnapshot {
    return {
      selectedCapabilities: cloneSelectedCapabilities(this.value.selectedCapabilities),
      blockedToolCapabilities: [...this.value.blockedToolCapabilities],
      requiredApprovals: [...this.value.requiredApprovals],
    };
  }
}

export class ToolCapabilityHandoffSelection {
  private constructor(private readonly value: SelectedToolCapabilities) {}

  static from(source: ToolCapabilityHandoffSelectionSource): ToolCapabilityHandoffSelection {
    return new ToolCapabilityHandoffSelection(source.selectedCapabilities());
  }

  selectedCapabilities(): SelectedToolCapabilities {
    return cloneSelectedCapabilities(this.value);
  }
}

function selectedNames(items: readonly RuntimeNamedCapabilityRef[]): readonly string[] {
  return items
    .filter(item => ToolCapabilityDecision.from(item.status).participatesInSelection())
    .map(item => item.name);
}

function approvalRequiredTools(items: readonly RuntimeToolCapabilityRef[]): readonly string[] {
  return items
    .filter(item => ToolCapabilityDecision.from(item.status).requiresApproval())
    .map(item => item.capability);
}

function approvalRequiredNames(
  prefix: 'mcp' | 'assistant_hook',
  items: readonly RuntimeNamedCapabilityRef[],
): readonly string[] {
  return items
    .filter(item => ToolCapabilityDecision.from(item.status).requiresApproval())
    .map(item => `${prefix}:${item.name}`);
}

function handoffRequiresApproval(input: ToolCapabilityAccessInput): boolean {
  return input.handoffApproval?.requiresApproval() ?? input.handoffNeedsApproval ?? false;
}

function cloneSelectedCapabilities(source: SelectedToolCapabilities): SelectedToolCapabilities {
  return {
    skills: [...source.skills],
    mcps: [...source.mcps],
    assistantHooks: [...source.assistantHooks],
    runtimePolicyHooks: [...source.runtimePolicyHooks],
    tools: [...source.tools],
  };
}
