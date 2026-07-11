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
  readonly selectedAgentSkillRefs?: readonly string[];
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

export type SelectedAgentGrantPolicyDecision = 'approved' | 'denied';

export interface SelectedAgentGrantPolicySourceDecisionSnapshot {
  readonly sourceRef: string;
  readonly decision: SelectedAgentGrantPolicyDecision;
  readonly reason: string;
}

export interface SelectedAgentGrantPolicyReviewSnapshot {
  readonly sourceCount: number;
  readonly approvedSourceRefs: readonly string[];
  readonly deniedSourceRefs: readonly string[];
  readonly decisions: readonly SelectedAgentGrantPolicySourceDecisionSnapshot[];
}

export class SelectedAgentCapabilityGrantPolicy {
  private constructor(private readonly selectedSkillRefs: readonly string[] | undefined) {}

  static from(input: {
    readonly selectedAgentSkillRefs?: readonly string[];
  }): SelectedAgentCapabilityGrantPolicy {
    return new SelectedAgentCapabilityGrantPolicy(
      input.selectedAgentSkillRefs?.map(normalizeSkillRef).filter(Boolean),
    );
  }

  review(sources: readonly CapabilityGrantSource[]): SelectedAgentGrantPolicyReview {
    return SelectedAgentGrantPolicyReview.from({
      sources,
      selectedSkillRefs: this.selectedSkillRefs,
    });
  }

  approvedSources(sources: readonly CapabilityGrantSource[]): readonly CapabilityGrantSource[] {
    return this.review(sources).approvedSources();
  }
}

export class SelectedAgentGrantPolicyReview {
  private constructor(
    private readonly sourceValues: readonly CapabilityGrantSource[],
    private readonly decisionsValue: readonly SelectedAgentGrantPolicySourceDecisionSnapshot[],
  ) {}

  static from(input: {
    readonly sources: readonly CapabilityGrantSource[];
    readonly selectedSkillRefs?: readonly string[];
  }): SelectedAgentGrantPolicyReview {
    return new SelectedAgentGrantPolicyReview(
      input.sources.map(source => ({ ...source })),
      input.sources.map(source => selectedAgentDecisionFor(source, input.selectedSkillRefs)),
    );
  }

  approvedSources(): readonly CapabilityGrantSource[] {
    const approvedRefs = new Set(this.approvedSourceRefs());
    return this.sourceValues
      .filter(source => approvedRefs.has(grantSourceRef(source)))
      .map(source => ({ ...source }));
  }

  approvedSourceRefs(): readonly string[] {
    return this.decisionsValue
      .filter(decision => decision.decision === 'approved')
      .map(decision => decision.sourceRef);
  }

  deniedSourceRefs(): readonly string[] {
    return this.decisionsValue
      .filter(decision => decision.decision === 'denied')
      .map(decision => decision.sourceRef);
  }

  decisions(): readonly SelectedAgentGrantPolicySourceDecisionSnapshot[] {
    return this.decisionsValue.map(decision => ({ ...decision }));
  }

  snapshot(): SelectedAgentGrantPolicyReviewSnapshot {
    return {
      sourceCount: this.sourceValues.length,
      approvedSourceRefs: this.approvedSourceRefs(),
      deniedSourceRefs: this.deniedSourceRefs(),
      decisions: this.decisions(),
    };
  }
}

export interface CapabilityGrantPreparation {
  prepare(input: CapabilityGrantPreparationInput): readonly Grant[];
}

export class DefaultCapabilityGrantPreparation implements CapabilityGrantPreparation {
  prepare(input: CapabilityGrantPreparationInput): readonly Grant[] {
    const approvedSources = SelectedAgentCapabilityGrantPolicy
      .from({ selectedAgentSkillRefs: input.selectedAgentSkillRefs })
      .approvedSources(input.sources);

    return CapabilityGrantSourceReview.from(approvedSources)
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

const normalizeSkillRef = (value: string): string => value.trim();

const selectedAgentDecisionFor = (
  source: CapabilityGrantSource,
  selectedSkillRefs: readonly string[] | undefined,
): SelectedAgentGrantPolicySourceDecisionSnapshot => {
  const sourceRef = grantSourceRef(source);
  if (source.kind !== 'skill' || selectedSkillRefs === undefined) {
    return {
      sourceRef,
      decision: 'approved',
      reason: `${sourceRef} is outside selected-agent skill grant narrowing.`,
    };
  }

  if (selectedSkillRefs.includes(normalizeSkillRef(source.name))) {
    return {
      sourceRef,
      decision: 'approved',
      reason: `${sourceRef} matches selected agent skillRefs.`,
    };
  }

  return {
    sourceRef,
    decision: 'denied',
    reason: `${sourceRef} is not present in selected agent skillRefs.`,
  };
};

const grantSourceRef = (source: CapabilityGrantSource): string => `${source.kind}:${source.name}`;
