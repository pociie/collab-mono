import {
  Approval,
} from './approval.js';
import {
  Grant,
  type GrantKind,
} from './grant.js';

export interface CapabilityGrantSource {
  readonly kind: GrantKind;
  readonly name: string;
  readonly status: string;
  readonly capability?: string;
  readonly requiresApproval?: boolean;
}

export interface ToolCapabilityLoadSource {
  readonly name: string;
  readonly status: string;
  readonly capability?: string;
}

export interface RuntimeCapabilityLoadSource {
  readonly name: string;
  readonly status: string;
}

export interface McpCapabilityLoadSource extends RuntimeCapabilityLoadSource {
  readonly requiresApproval?: boolean;
}

export interface CapabilityGrantLoadSource {
  readonly toolLoads: readonly ToolCapabilityLoadSource[];
  readonly skillLoads: readonly RuntimeCapabilityLoadSource[];
  readonly mcpLoads: readonly McpCapabilityLoadSource[];
  readonly assistantHookLoads: readonly RuntimeCapabilityLoadSource[];
  readonly runtimePolicyHookLoads: readonly RuntimeCapabilityLoadSource[];
}

export interface CapabilityGrantSourceSetSnapshot {
  readonly sources: readonly CapabilityGrantSource[];
  readonly sourceCount: number;
}

export class CapabilityGrantSourceSet {
  private constructor(private readonly sourcesValue: readonly CapabilityGrantSource[]) {}

  static fromRuntimeLoads(input: CapabilityGrantLoadSource): CapabilityGrantSourceSet {
    return new CapabilityGrantSourceSet([
      ...input.toolLoads.map(load => ({
        kind: 'tool' as const,
        name: load.name,
        status: load.status,
        capability: load.capability,
      })),
      ...input.skillLoads.map(load => ({
        kind: 'skill' as const,
        name: load.name,
        status: load.status,
      })),
      ...input.mcpLoads.map(load => ({
        kind: 'mcp' as const,
        name: load.name,
        status: load.status,
        requiresApproval: load.requiresApproval,
      })),
      ...input.assistantHookLoads.map(load => ({
        kind: 'assistant_hook' as const,
        name: load.name,
        status: load.status,
      })),
      ...input.runtimePolicyHookLoads.map(load => ({
        kind: 'runtime_policy_hook' as const,
        name: load.name,
        status: load.status,
      })),
    ]);
  }

  sources(): readonly CapabilityGrantSource[] {
    return this.sourcesValue.map(source => ({ ...source }));
  }

  sourceCount(): number {
    return this.sourcesValue.length;
  }

  review(): CapabilityGrantSourceReview {
    return CapabilityGrantSourceReview.from(this.sourcesValue);
  }

  snapshot(): CapabilityGrantSourceSetSnapshot {
    return {
      sources: this.sources(),
      sourceCount: this.sourceCount(),
    };
  }
}

export interface CapabilityGrantPreparationInput {
  readonly sources: readonly CapabilityGrantSource[];
}

export interface CapabilityGrantSourceDecisionSnapshot {
  readonly status: string;
  readonly canPrepareGrant: boolean;
  readonly requiresApproval: boolean;
}

export class CapabilityGrantSourceDecision {
  private constructor(private readonly value: CapabilityGrantSourceDecisionSnapshot) {}

  static from(source: CapabilityGrantSource): CapabilityGrantSourceDecision {
    const status = source.status;
    return new CapabilityGrantSourceDecision({
      status,
      canPrepareGrant: status !== 'blocked' &&
        status !== 'blocked_by_policy' &&
        status !== 'failed',
      requiresApproval: source.requiresApproval === true ||
        status === 'requires_approval',
    });
  }

  canPrepareGrant(): boolean {
    return this.value.canPrepareGrant;
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  snapshot(): CapabilityGrantSourceDecisionSnapshot {
    return { ...this.value };
  }
}

export interface CapabilityGrantSourceReviewSnapshot {
  readonly sourceCount: number;
  readonly preparableSourceCount: number;
  readonly approvalRequiredSourceRefs: readonly string[];
  readonly blockedSourceRefs: readonly string[];
}

export class CapabilityGrantSourceReview {
  private constructor(private readonly sourceValues: readonly CapabilityGrantSource[]) {}

  static from(sources: readonly CapabilityGrantSource[]): CapabilityGrantSourceReview {
    return new CapabilityGrantSourceReview(sources.map(source => ({ ...source })));
  }

  sourceCount(): number {
    return this.sourceValues.length;
  }

  preparableSources(): readonly CapabilityGrantSource[] {
    return this.sourceValues
      .filter(source => this.decisionFor(source).canPrepareGrant())
      .map(source => ({ ...source }));
  }

  preparableSourceCount(): number {
    return this.preparableSources().length;
  }

  approvalRequiredSourceRefs(): readonly string[] {
    return this.sourceValues
      .filter(source => this.decisionFor(source).requiresApproval())
      .map(source => this.sourceRef(source));
  }

  blockedSourceRefs(): readonly string[] {
    return this.sourceValues
      .filter(source => !this.decisionFor(source).canPrepareGrant())
      .map(source => this.sourceRef(source));
  }

  snapshot(): CapabilityGrantSourceReviewSnapshot {
    return {
      sourceCount: this.sourceCount(),
      preparableSourceCount: this.preparableSourceCount(),
      approvalRequiredSourceRefs: this.approvalRequiredSourceRefs(),
      blockedSourceRefs: this.blockedSourceRefs(),
    };
  }

  private decisionFor(source: CapabilityGrantSource): CapabilityGrantSourceDecision {
    return CapabilityGrantSourceDecision.from(source);
  }

  private sourceRef(source: CapabilityGrantSource): string {
    return `${source.kind}:${source.name}`;
  }
}

export interface CapabilityGrantPreparation {
  prepare(input: CapabilityGrantPreparationInput): readonly Grant[];
}

export class DefaultCapabilityGrantPreparation implements CapabilityGrantPreparation {
  prepare(input: CapabilityGrantPreparationInput): readonly Grant[] {
    return CapabilityGrantSourceReview.from(input.sources)
      .preparableSources()
      .map(source => this.prepareGrant(source));
  }

  private prepareGrant(source: CapabilityGrantSource): Grant {
    const decision = CapabilityGrantSourceDecision.from(source);
    return Grant.of({
      id: this.grantId(source),
      kind: source.kind,
      name: source.name,
      capability: source.capability,
      requiresApproval: decision.requiresApproval(),
    });
  }

  private grantId(source: CapabilityGrantSource): string {
    return `${source.kind}:${source.name}`;
  }
}

export interface ApprovalRequirementPreparationInput {
  readonly grants: readonly Grant[];
}

export interface ApprovalRequirementPreparation {
  prepare(input: ApprovalRequirementPreparationInput): readonly Approval[];
}

export class DefaultApprovalRequirementPreparation implements ApprovalRequirementPreparation {
  prepare(input: ApprovalRequirementPreparationInput): readonly Approval[] {
    return input.grants
      .filter(grant => grant.requiresApproval())
      .map(grant => Approval.of({
        id: `approval:${grant.ref().toString()}`,
        grantRef: grant.ref(),
        reason: `${grant.ref().toString()} requires approval before runtime execution.`,
      }));
  }
}
