import {
  ToolCapabilityAccess,
} from './tool-capability-access.js';
import type {
  ToolCapabilityAccessSnapshot,
  ToolCapabilityHandoffApprovalSource,
} from './tool-capability-access.js';

export type ToolCapabilityDecisionStatus =
  | 'candidate'
  | 'selected'
  | 'blocked_by_policy'
  | 'requires_approval'
  | 'loaded'
  | 'executed'
  | 'allowed'
  | 'blocked'
  | 'modified'
  | 'warned'
  | 'failed'
  | 'promoted';

export interface RuntimeToolCapabilityRef {
  readonly name: string;
  readonly capability: string;
  readonly status: ToolCapabilityDecisionStatus;
}

export interface RuntimeNamedCapabilityRef {
  readonly name: string;
  readonly status: ToolCapabilityDecisionStatus;
}

export interface ToolCapabilitySetSnapshot {
  readonly tools: readonly RuntimeToolCapabilityRef[];
  readonly skills: readonly RuntimeNamedCapabilityRef[];
  readonly mcps: readonly RuntimeNamedCapabilityRef[];
  readonly assistantHooks: readonly RuntimeNamedCapabilityRef[];
  readonly runtimePolicyHooks: readonly RuntimeNamedCapabilityRef[];
}

export interface ToolCapabilityManifestSnapshot {
  readonly capabilitySet: ToolCapabilitySetSnapshot;
  readonly access: ToolCapabilityAccessSnapshot;
}

export interface SelectedToolCapabilities {
  readonly skills: readonly string[];
  readonly mcps: readonly string[];
  readonly assistantHooks: readonly string[];
  readonly runtimePolicyHooks: readonly string[];
  readonly tools: readonly string[];
}

const cloneTool = (tool: RuntimeToolCapabilityRef): RuntimeToolCapabilityRef => ({
  ...tool,
});

const cloneNamed = (capability: RuntimeNamedCapabilityRef): RuntimeNamedCapabilityRef => ({
  ...capability,
});

const cloneSnapshot = (snapshot: ToolCapabilitySetSnapshot): ToolCapabilitySetSnapshot => ({
  tools: snapshot.tools.map(cloneTool),
  skills: snapshot.skills.map(cloneNamed),
  mcps: snapshot.mcps.map(cloneNamed),
  assistantHooks: snapshot.assistantHooks.map(cloneNamed),
  runtimePolicyHooks: snapshot.runtimePolicyHooks.map(cloneNamed),
});

export class ToolCapabilityManifest {
  private constructor(
    private readonly capabilitySet: ToolCapabilitySetSnapshot,
    private readonly accessValue: ToolCapabilityAccess,
  ) {}

  static from(input: {
    readonly snapshot: ToolCapabilitySetSnapshot;
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
  }): ToolCapabilityManifest {
    const capabilitySet = cloneSnapshot(input.snapshot);
    return new ToolCapabilityManifest(
      capabilitySet,
      ToolCapabilityAccess.from({
        snapshot: capabilitySet,
        handoffApproval: input.handoffApproval,
        handoffNeedsApproval: input.handoffNeedsApproval,
      }),
    );
  }

  access(): ToolCapabilityAccess {
    return ToolCapabilityAccess.from({
      snapshot: this.capabilitySet,
      handoffNeedsApproval: this.handoffNeedsApproval(),
    });
  }

  selectedCapabilities(): SelectedToolCapabilities {
    return this.accessValue.selectedCapabilities();
  }

  blockedToolCapabilities(): readonly string[] {
    return this.accessValue.blockedToolCapabilities();
  }

  requiredApprovals(): readonly string[] {
    return this.accessValue.requiredApprovals();
  }

  capabilitySetSnapshot(): ToolCapabilitySetSnapshot {
    return cloneSnapshot(this.capabilitySet);
  }

  snapshot(): ToolCapabilityManifestSnapshot {
    return {
      capabilitySet: this.capabilitySetSnapshot(),
      access: this.accessValue.snapshot(),
    };
  }

  private handoffNeedsApproval(): boolean {
    return this.accessValue.requiredApprovals().includes('handoff');
  }
}

export class ToolCapabilitySet {
  private constructor(private readonly state: ToolCapabilitySetSnapshot) {}

  static fromSnapshot(snapshot: ToolCapabilitySetSnapshot): ToolCapabilitySet {
    return new ToolCapabilitySet(cloneSnapshot(snapshot));
  }

  manifest(input?: {
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
  }): ToolCapabilityManifest {
    return ToolCapabilityManifest.from({
      snapshot: this.state,
      handoffApproval: input?.handoffApproval,
      handoffNeedsApproval: input?.handoffNeedsApproval,
    });
  }

  capabilityAccess(input?: {
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
  }): ToolCapabilityAccess {
    return this.manifest(input).access();
  }

  selectedCapabilities(): SelectedToolCapabilities {
    return this.manifest().selectedCapabilities();
  }

  blockedToolCapabilities(): readonly string[] {
    return this.manifest().blockedToolCapabilities();
  }

  requiredApprovals(input?: {
    readonly handoffApproval?: ToolCapabilityHandoffApprovalSource;
    readonly handoffNeedsApproval?: boolean;
  }): readonly string[] {
    return this.manifest(input).requiredApprovals();
  }

  toSnapshot(): ToolCapabilitySetSnapshot {
    return cloneSnapshot(this.state);
  }

}
