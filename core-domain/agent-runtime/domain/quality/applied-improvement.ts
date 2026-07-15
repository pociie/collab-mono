import {
  ProposalProfile,
  type ImprovementProposal,
  type ImprovementTarget,
} from './improvement-proposal.js';
import type { HarnessMetricId } from '../preset/harness-metric-config.js';
import {
  instructionOverridden,
  type AgentDefinition,
} from '../agent-definition/index.js';
import {
  flowArtifactsRefreshed,
  flowPolicyAdjusted,
  flowSpecAdjusted,
  type ExecutionPolicy,
  type WorkflowDeclaration,
  type WorkflowSpec,
} from '../workflow-declaration/index.js';
import {
  QualityProfile,
  gateAdded,
  improvementApplied,
  type WorkflowQualityProfile,
} from './workflow-quality-profile.js';
import type {
  WorkflowDeclarationImproved,
} from '../events/index.js';

export type AppliedImprovement = {
  readonly id: string;
  readonly proposalId: string;
  readonly appliedAt: Date;
  readonly autoApplied: boolean;
  readonly target: ImprovementTarget;
  readonly signalIds: HarnessMetricId[];
  readonly changeDescription: string;
  readonly rollbackSnapshot: {
    declarationSnapshot?: WorkflowDeclaration;
    agentSnapshot?: AgentDefinition;
  };
};

export type AppliedImprovementWorkflowChange =
  | {
      readonly kind: 'workflow_spec';
      readonly declarationId: string;
      readonly patch: Partial<WorkflowSpec>;
    }
  | {
      readonly kind: 'execution_policy';
      readonly declarationId: string;
      readonly patch: Partial<ExecutionPolicy>;
    };

export type AppliedImprovementAgentInstructionChange = {
  readonly agentId: string;
  readonly appendix: string;
};

export type AppliedImprovementQualityGateChange = Extract<ImprovementTarget, { readonly kind: 'quality_gate' }>['gate'];

export interface AppliedImprovementWorkflowApplication {
  readonly declarationId: string;
  readonly goalId?: string;
  readonly rollbackSnapshot: WorkflowDeclaration;
  readonly updatedDeclaration: WorkflowDeclaration;
}

export interface AppliedImprovementAgentInstructionApplication {
  readonly agentId: string;
  readonly rollbackSnapshot: AgentDefinition;
  readonly updatedAgent: AgentDefinition;
}

export interface AppliedImprovementProfileApplication {
  readonly updatedProfile: WorkflowQualityProfile;
}

export interface AppliedImprovementTargetRequirements {
  readonly declarationId?: string;
  readonly agentId?: string;
}

export interface AppliedImprovementTargetResolutionSnapshot extends AppliedImprovementTargetRequirements {
  readonly requiresWorkflowDeclaration: boolean;
  readonly requiresAgentDefinition: boolean;
}

export interface AppliedImprovementResolvedTargets {
  readonly profile: WorkflowQualityProfile;
  readonly declaration?: WorkflowDeclaration;
  readonly agent?: AgentDefinition;
}

export interface AppliedImprovementApplicationSet {
  readonly workflowApplication?: AppliedImprovementWorkflowApplication;
  readonly agentApplication?: AppliedImprovementAgentInstructionApplication;
  readonly profileApplication: AppliedImprovementProfileApplication;
  readonly applied: AppliedImprovement;
}

export interface AppliedImprovementWorkflowEventMaterial {
  readonly declarationId: string;
  readonly goalId?: string;
  readonly changeDescription: string;
  readonly appliedAt: Date;
}

export interface AppliedImprovementChangeSnapshot {
  readonly description: string;
  readonly targetKind: ImprovementTarget['kind'];
}

export interface AppliedImprovementRollbackApplication {
  readonly declarationSnapshot?: WorkflowDeclaration;
  readonly agentSnapshot?: AgentDefinition;
  readonly updatedProfile?: WorkflowQualityProfile;
}

export type AppliedImprovementRollbackOutcomeSnapshot = AppliedImprovementRollbackApplication;

export interface RollbackRestorationSnapshot {
  readonly hasWorkflowRollback: boolean;
  readonly hasAgentRollback: boolean;
  readonly hasProfileUpdate: boolean;
  readonly restoredTargetCount: number;
}

function executionPolicyPatchFor(
  target: Extract<ImprovementTarget, { readonly kind: 'execution_policy' }>,
): Partial<ExecutionPolicy> {
  if (target.field === 'maxCoordination') {
    const value = target.suggested === 'unlimited'
      ? 'unlimited'
      : Number(target.suggested);
    return {
      maxCoordination: value === 1 || value === 2 || value === 3 || value === 5 || value === 'unlimited'
        ? value
        : undefined,
    };
  }
  return {
    maxSessionWait: target.suggested as ExecutionPolicy['maxSessionWait'],
  };
}

function changeDescriptionFor(target: ImprovementTarget): string {
  switch (target.kind) {
    case 'workflow_spec':
      return `[${target.declarationId}] spec.${target.field}: ${target.current} -> ${target.suggested}`;
    case 'execution_policy':
      return `[${target.declarationId}] policy.${target.field}: ${target.current} -> ${target.suggested}`;
    case 'agent_instruction':
      return `[${target.agentId}] instructions 추가: "${target.appendix.slice(0, 40)}..."`;
    case 'quality_gate':
      return `[${target.agentId}] QualityGate(${target.gate.kind}) 추가`;
    case 'route_governance_policy':
      return `[${target.ownerModule}] route governance: ${target.current} -> ${target.suggested}`;
    case 'validation_depth':
      return `[${target.ownerModule}] validation depth: ${target.current} -> ${target.suggested}`;
    case 'loop_skill_package':
      return `[${target.ownerModule}] loop skill package: ${target.skillPackageRef}`;
    case 'observation_schema':
      return `[${target.ownerModule}] observation schema field: ${target.field}`;
  }
}

const cloneDate = (date: Date): Date => new Date(date.getTime());

const cloneAgentDefinition = (agent: AgentDefinition): AgentDefinition => ({
  ...agent,
  scope: [...agent.scope],
  skills: [...agent.skills],
  mcps: [...agent.mcps],
});

const cloneWorkflowDeclaration = (declaration: WorkflowDeclaration): WorkflowDeclaration => ({
  ...declaration,
  spec: { ...declaration.spec },
  policy: { ...declaration.policy },
  handoff: { ...declaration.handoff },
  artifacts: { ...declaration.artifacts },
});

const cloneWorkflowQualityProfile = (profile: WorkflowQualityProfile): WorkflowQualityProfile =>
  QualityProfile.rehydrate(profile).snapshot();

const cloneQualityGate = (
  gate: AppliedImprovementQualityGateChange,
): AppliedImprovementQualityGateChange => ({
  ...gate,
  config: cloneRecord(gate.config),
});

const cloneImprovementTarget = (target: ImprovementTarget): ImprovementTarget => {
  if (target.kind === 'quality_gate') {
    return {
      ...target,
      gate: cloneQualityGate(target.gate),
    };
  }
  return { ...target };
};

const cloneImprovementProposal = (proposal: ImprovementProposal): ImprovementProposal => ({
  ...proposal,
  signalIds: [...proposal.signalIds],
  target: cloneImprovementTarget(proposal.target),
});

const cloneRollbackSnapshot = (
  snapshot: AppliedImprovement['rollbackSnapshot'],
): AppliedImprovement['rollbackSnapshot'] => ({
  declarationSnapshot: snapshot.declarationSnapshot
    ? cloneWorkflowDeclaration(snapshot.declarationSnapshot)
    : undefined,
  agentSnapshot: snapshot.agentSnapshot
    ? cloneAgentDefinition(snapshot.agentSnapshot)
    : undefined,
});

const cloneAppliedImprovement = (record: AppliedImprovement): AppliedImprovement => ({
  ...record,
  appliedAt: cloneDate(record.appliedAt),
  target: cloneImprovementTarget(record.target),
  signalIds: [...record.signalIds],
  rollbackSnapshot: cloneRollbackSnapshot(record.rollbackSnapshot),
});

const cloneRollbackApplication = (
  application: AppliedImprovementRollbackApplication,
): AppliedImprovementRollbackApplication => ({
  declarationSnapshot: application.declarationSnapshot
    ? cloneWorkflowDeclaration(application.declarationSnapshot)
    : undefined,
  agentSnapshot: application.agentSnapshot
    ? cloneAgentDefinition(application.agentSnapshot)
    : undefined,
  updatedProfile: application.updatedProfile
    ? cloneWorkflowQualityProfile(application.updatedProfile)
    : undefined,
});

const cloneWorkflowApplication = (
  application: AppliedImprovementWorkflowApplication,
): AppliedImprovementWorkflowApplication => ({
  declarationId: application.declarationId,
  goalId: application.goalId,
  rollbackSnapshot: cloneWorkflowDeclaration(application.rollbackSnapshot),
  updatedDeclaration: cloneWorkflowDeclaration(application.updatedDeclaration),
});

const cloneAgentApplication = (
  application: AppliedImprovementAgentInstructionApplication,
): AppliedImprovementAgentInstructionApplication => ({
  agentId: application.agentId,
  rollbackSnapshot: cloneAgentDefinition(application.rollbackSnapshot),
  updatedAgent: cloneAgentDefinition(application.updatedAgent),
});

const cloneProfileApplication = (
  application: AppliedImprovementProfileApplication,
): AppliedImprovementProfileApplication => ({
  updatedProfile: cloneWorkflowQualityProfile(application.updatedProfile),
});

const cloneApplicationSet = (
  application: AppliedImprovementApplicationSet,
): AppliedImprovementApplicationSet => ({
  workflowApplication: application.workflowApplication
    ? cloneWorkflowApplication(application.workflowApplication)
    : undefined,
  agentApplication: application.agentApplication
    ? cloneAgentApplication(application.agentApplication)
    : undefined,
  profileApplication: cloneProfileApplication(application.profileApplication),
  applied: cloneAppliedImprovement(application.applied),
});

const cloneRecord = (record: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, cloneUnknown(value)]),
  );

const cloneUnknown = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (isRecord(value)) {
    return cloneRecord(value);
  }
  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';

export class AppliedImprovementPlan {
  private readonly proposal: ImprovementProposal;
  private readonly appliedAt: Date;
  private readonly autoApplied: boolean;

  private constructor(
    proposal: ImprovementProposal,
    appliedAt: Date,
    autoApplied: boolean,
  ) {
    this.proposal = cloneImprovementProposal(proposal);
    this.appliedAt = cloneDate(appliedAt);
    this.autoApplied = autoApplied;
  }

  static fromAccepted(input: {
    readonly proposal: ImprovementProposal;
    readonly appliedAt: Date;
    readonly autoApplied?: boolean;
  }): AppliedImprovementPlan {
    return new AppliedImprovementPlan(input.proposal, input.appliedAt, input.autoApplied ?? false);
  }

  appliedId(): string {
    return `applied-${this.sourceProposal().id()}-${this.appliedAt.getTime()}`;
  }

  appliedAtSnapshot(): Date {
    return cloneDate(this.appliedAt);
  }

  isAutoApplied(): boolean {
    return this.autoApplied;
  }

  copy(): AppliedImprovementPlan {
    return new AppliedImprovementPlan(this.proposal, this.appliedAt, this.autoApplied);
  }

  proposalId(): string {
    return this.sourceProposal().id();
  }

  sourceProposal(): ProposalProfile {
    return ProposalProfile.from(this.proposal);
  }

  target(): ImprovementTarget {
    return this.sourceProposal().target();
  }

  targetResolution(): AppliedImprovementTargetResolution {
    return AppliedImprovementTargetResolution.from({
      declarationId: this.workflowChange()?.declarationId,
      agentId: this.agentInstructionChange()?.agentId,
    });
  }

  targetRequirements(): AppliedImprovementTargetRequirements {
    const resolution = this.targetResolution();
    return {
      declarationId: resolution.declarationId(),
      agentId: resolution.agentId(),
    };
  }

  signalIds(): readonly HarnessMetricId[] {
    return this.sourceProposal().signalIds();
  }

  change(): AppliedImprovementChange {
    return AppliedImprovementChange.fromTarget(this.sourceProposal().target());
  }

  changeDescription(): string {
    return this.change().description();
  }

  workflowChange(): AppliedImprovementWorkflowChange | undefined {
    const target = this.sourceProposal().target();
    if (target.kind === 'workflow_spec') {
      return {
        kind: target.kind,
        declarationId: target.declarationId,
        patch: { [target.field]: target.suggested } as Partial<WorkflowSpec>,
      };
    }
    if (target.kind === 'execution_policy') {
      return {
        kind: target.kind,
        declarationId: target.declarationId,
        patch: executionPolicyPatchFor(target),
      };
    }
    return undefined;
  }

  agentInstructionChange(): AppliedImprovementAgentInstructionChange | undefined {
    const target = this.sourceProposal().target();
    return target.kind === 'agent_instruction'
      ? { agentId: target.agentId, appendix: target.appendix }
      : undefined;
  }

  qualityGateChange(): AppliedImprovementQualityGateChange | undefined {
    const target = this.sourceProposal().target();
    return target.kind === 'quality_gate' ? cloneQualityGate(target.gate) : undefined;
  }

  applyToWorkflowDeclaration(declaration: WorkflowDeclaration): AppliedImprovementWorkflowApplication | undefined {
    const workflowChange = this.workflowChange();
    if (!workflowChange) return undefined;
    const updated = workflowChange.kind === 'workflow_spec'
      ? flowSpecAdjusted(declaration, workflowChange.patch)
      : flowPolicyAdjusted(declaration, workflowChange.patch);
    return {
      declarationId: declaration.id,
      goalId: declaration.goalId,
      rollbackSnapshot: cloneWorkflowDeclaration(declaration),
      updatedDeclaration: cloneWorkflowDeclaration(flowArtifactsRefreshed(updated)),
    };
  }

  applyToAgentInstruction(agent: AgentDefinition): AppliedImprovementAgentInstructionApplication | undefined {
    const change = this.agentInstructionChange();
    if (!change) return undefined;
    const combined = agent.instructions.trim()
      ? `${agent.instructions}\n${change.appendix}`
      : change.appendix;
    return {
      agentId: agent.id,
      rollbackSnapshot: cloneAgentDefinition(agent),
      updatedAgent: cloneAgentDefinition(instructionOverridden(agent, combined)),
    };
  }

  applyToProfile(profile: WorkflowQualityProfile): AppliedImprovementProfileApplication {
    const qualityGateChange = this.qualityGateChange();
    const withGate = qualityGateChange ? gateAdded(profile, qualityGateChange) : profile;
    return {
      updatedProfile: cloneWorkflowQualityProfile(improvementApplied(withGate, this.sourceProposal().id())),
    };
  }

  applyToResolvedTargets(input: AppliedImprovementResolvedTargets): AppliedImprovementApplicationSet {
    this.targetResolution().ensureResolved(input);

    const workflowApplication = input.declaration
      ? this.applyToWorkflowDeclaration(input.declaration)
      : undefined;
    const agentApplication = input.agent
      ? this.applyToAgentInstruction(input.agent)
      : undefined;
    const profileApplication = this.applyToProfile(input.profile);
    return {
      workflowApplication,
      agentApplication,
      profileApplication,
      applied: this.withRollback({
        declarationSnapshot: workflowApplication?.rollbackSnapshot,
        agentSnapshot: agentApplication?.rollbackSnapshot,
      }),
    };
  }

  withRollback(input: {
    readonly declarationSnapshot?: WorkflowDeclaration;
    readonly agentSnapshot?: AgentDefinition;
  } = {}): AppliedImprovement {
    const sourceProposal = this.sourceProposal();
    return {
      id: this.appliedId(),
      proposalId: sourceProposal.id(),
      appliedAt: cloneDate(this.appliedAt),
      autoApplied: this.autoApplied,
      target: sourceProposal.target(),
      signalIds: [...sourceProposal.signalIds()],
      changeDescription: this.change().description(),
      rollbackSnapshot: cloneRollbackSnapshot(input),
    };
  }
}

export class AppliedImprovementAcceptance {
  private constructor(
    private readonly planValue: AppliedImprovementPlan,
    private readonly profileValue: WorkflowQualityProfile,
  ) {}

  static accept(input: {
    readonly profile: WorkflowQualityProfile;
    readonly proposalId: string;
    readonly appliedAt: Date;
    readonly autoApplied?: boolean;
  }): AppliedImprovementAcceptance {
    const profileRoot = QualityProfile.rehydrate(input.profile);
    profileRoot.acceptImprovement(input.proposalId);
    const acceptedProposal = profileRoot.acceptedImprovement(input.proposalId);

    return new AppliedImprovementAcceptance(
      AppliedImprovementPlan.fromAccepted({
        proposal: acceptedProposal.proposal(),
        appliedAt: input.appliedAt,
        autoApplied: input.autoApplied,
      }),
      profileRoot.snapshot(),
    );
  }

  plan(): AppliedImprovementPlan {
    return this.planValue.copy();
  }

  profile(): WorkflowQualityProfile {
    return cloneWorkflowQualityProfile(this.profileValue);
  }
}

export class AppliedImprovementChange {
  private constructor(private readonly value: AppliedImprovementChangeSnapshot) {}

  static fromTarget(target: ImprovementTarget): AppliedImprovementChange {
    return new AppliedImprovementChange({
      description: changeDescriptionFor(target),
      targetKind: target.kind,
    });
  }

  description(): string {
    return this.value.description;
  }

  targetKind(): ImprovementTarget['kind'] {
    return this.value.targetKind;
  }

  snapshot(): AppliedImprovementChangeSnapshot {
    return { ...this.value };
  }
}

export class AppliedImprovementApplicationMaterial {
  private readonly application: AppliedImprovementApplicationSet;

  private constructor(application: AppliedImprovementApplicationSet) {
    this.application = cloneApplicationSet(application);
  }

  static from(application: AppliedImprovementApplicationSet): AppliedImprovementApplicationMaterial {
    return new AppliedImprovementApplicationMaterial(application);
  }

  workflowDeclarationUpdates(): readonly WorkflowDeclaration[] {
    return this.application.workflowApplication
      ? [cloneWorkflowDeclaration(this.application.workflowApplication.updatedDeclaration)]
      : [];
  }

  agentDefinitionUpdates(): readonly AgentDefinition[] {
    return this.application.agentApplication
      ? [cloneAgentDefinition(this.application.agentApplication.updatedAgent)]
      : [];
  }

  qualityProfileUpdates(): readonly WorkflowQualityProfile[] {
    return [cloneWorkflowQualityProfile(this.application.profileApplication.updatedProfile)];
  }

  appliedImprovement(): AppliedImprovement {
    return cloneAppliedImprovement(this.application.applied);
  }

  workflowImprovementEvents(): readonly AppliedImprovementWorkflowEventMaterial[] {
    return this.application.workflowApplication
      ? [{
          declarationId: this.application.workflowApplication.declarationId,
          goalId: this.application.workflowApplication.goalId,
          changeDescription: this.application.applied.changeDescription,
          appliedAt: cloneDate(this.application.applied.appliedAt),
        }]
      : [];
  }

  workflowDeclarationImprovedEvents(): readonly WorkflowDeclarationImproved[] {
    return this.workflowImprovementEvents().map(event => ({
      kind: 'WorkflowDeclarationImproved',
      declarationId: event.declarationId,
      goalId: event.goalId,
      changeDescription: event.changeDescription,
      appliedAt: cloneDate(event.appliedAt),
    }));
  }
}

export class AppliedImprovementTargetResolution {
  private constructor(private readonly value: AppliedImprovementTargetResolutionSnapshot) {}

  static from(input: AppliedImprovementTargetRequirements): AppliedImprovementTargetResolution {
    return new AppliedImprovementTargetResolution({
      declarationId: input.declarationId,
      agentId: input.agentId,
      requiresWorkflowDeclaration: input.declarationId !== undefined,
      requiresAgentDefinition: input.agentId !== undefined,
    });
  }

  declarationId(): string | undefined {
    return this.value.declarationId;
  }

  agentId(): string | undefined {
    return this.value.agentId;
  }

  requiresWorkflowDeclaration(): boolean {
    return this.value.requiresWorkflowDeclaration;
  }

  requiresAgentDefinition(): boolean {
    return this.value.requiresAgentDefinition;
  }

  ensureResolved(input: {
    readonly declaration?: unknown;
    readonly agent?: unknown;
  }): void {
    if (this.requiresWorkflowDeclaration() && !input.declaration) {
      throw new Error(`Declaration not found: ${this.declarationId()}`);
    }

    if (this.requiresAgentDefinition() && !input.agent) {
      throw new Error(`Agent not found: ${this.agentId()}`);
    }
  }

  snapshot(): AppliedImprovementTargetResolutionSnapshot {
    return { ...this.value };
  }
}

export class AppliedImprovementRollbackPlan {
  private readonly record: AppliedImprovement;
  private readonly profiles: readonly WorkflowQualityProfile[];

  private constructor(
    record: AppliedImprovement,
    profiles: readonly WorkflowQualityProfile[],
  ) {
    this.record = cloneAppliedImprovement(record);
    this.profiles = profiles.map(cloneWorkflowQualityProfile);
  }

  static from(input: {
    readonly record: AppliedImprovement;
    readonly profiles: readonly WorkflowQualityProfile[];
  }): AppliedImprovementRollbackPlan {
    return new AppliedImprovementRollbackPlan(input.record, input.profiles);
  }

  restoration(): AppliedImprovementRollbackOutcome {
    const profile = this.profileContainingAppliedProposal();
    profile?.markImprovementRolledBack(this.record.proposalId);
    return AppliedImprovementRollbackOutcome.from({
      declarationSnapshot: this.record.rollbackSnapshot.declarationSnapshot,
      agentSnapshot: this.record.rollbackSnapshot.agentSnapshot,
      updatedProfile: profile?.snapshot(),
    });
  }

  restore(): AppliedImprovementRollbackApplication {
    return this.restoration().application();
  }

  private profileContainingAppliedProposal(): QualityProfile | undefined {
    return this.profiles
      .map(profile => QualityProfile.rehydrate(profile))
      .find(profile => profile.proposalSelection(this.record.proposalId).containsProposal());
  }
}

export class AppliedImprovementRollbackOutcome {
  private constructor(private readonly value: AppliedImprovementRollbackOutcomeSnapshot) {}

  static from(application: AppliedImprovementRollbackApplication): AppliedImprovementRollbackOutcome {
    return new AppliedImprovementRollbackOutcome(cloneRollbackApplication(application));
  }

  restoration(): RollbackRestoration {
    return RollbackRestoration.from(this.value);
  }

  hasWorkflowRollback(): boolean {
    return this.restoration().hasWorkflowRollback();
  }

  hasAgentRollback(): boolean {
    return this.restoration().hasAgentRollback();
  }

  hasProfileUpdate(): boolean {
    return this.restoration().hasProfileUpdate();
  }

  declarationSnapshot(): WorkflowDeclaration | undefined {
    return this.value.declarationSnapshot
      ? cloneWorkflowDeclaration(this.value.declarationSnapshot)
      : undefined;
  }

  workflowDeclarationRestorations(): readonly WorkflowDeclaration[] {
    return this.value.declarationSnapshot
      ? [cloneWorkflowDeclaration(this.value.declarationSnapshot)]
      : [];
  }

  agentSnapshot(): AgentDefinition | undefined {
    return this.value.agentSnapshot
      ? cloneAgentDefinition(this.value.agentSnapshot)
      : undefined;
  }

  agentDefinitionRestorations(): readonly AgentDefinition[] {
    return this.value.agentSnapshot
      ? [cloneAgentDefinition(this.value.agentSnapshot)]
      : [];
  }

  updatedProfile(): WorkflowQualityProfile | undefined {
    return this.value.updatedProfile
      ? cloneWorkflowQualityProfile(this.value.updatedProfile)
      : undefined;
  }

  qualityProfileRestorations(): readonly WorkflowQualityProfile[] {
    return this.value.updatedProfile
      ? [cloneWorkflowQualityProfile(this.value.updatedProfile)]
      : [];
  }

  application(): AppliedImprovementRollbackApplication {
    return cloneRollbackApplication(this.value);
  }
}

export class RollbackRestoration {
  private constructor(private readonly value: RollbackRestorationSnapshot) {}

  static from(application: AppliedImprovementRollbackApplication): RollbackRestoration {
    const hasWorkflowRollback = application.declarationSnapshot !== undefined;
    const hasAgentRollback = application.agentSnapshot !== undefined;
    const hasProfileUpdate = application.updatedProfile !== undefined;
    return new RollbackRestoration({
      hasWorkflowRollback,
      hasAgentRollback,
      hasProfileUpdate,
      restoredTargetCount: [
        hasWorkflowRollback,
        hasAgentRollback,
        hasProfileUpdate,
      ].filter(Boolean).length,
    });
  }

  hasWorkflowRollback(): boolean {
    return this.value.hasWorkflowRollback;
  }

  hasAgentRollback(): boolean {
    return this.value.hasAgentRollback;
  }

  hasProfileUpdate(): boolean {
    return this.value.hasProfileUpdate;
  }

  restoredTargetCount(): number {
    return this.value.restoredTargetCount;
  }

  snapshot(): RollbackRestorationSnapshot {
    return { ...this.value };
  }
}
