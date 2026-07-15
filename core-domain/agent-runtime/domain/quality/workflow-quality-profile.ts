import type { WorkflowObservation } from './workflow-observation.js';
import type { QualitySignal, SignalStatus, SignalTrend } from './quality-signal.js';
import type { QualityGate } from './quality-gate.js';
import type { ImprovementProposal, ImprovementTarget } from './improvement-proposal.js';
import {
  Proposal,
  ProposalProfile,
} from './improvement-proposal.js';
import type { HarnessMetricConfig, HarnessMetricId } from '../preset/harness-metric-config.js';
import type { WorkflowDeclaration } from '../workflow-declaration/workflow-declaration.js';

export type WorkflowQualityProfile = {
  id: string;
  declarationId: string;
  observations: WorkflowObservation[];
  signals: QualitySignal[];
  gates: QualityGate[];
  proposals: ImprovementProposal[];
};

export class WorkflowQualityProfilePresence {
  private constructor(
    private readonly declarationIdValue: string,
    private readonly profileValue?: WorkflowQualityProfile,
  ) {}

  static from(input: {
    readonly declarationId: string;
    readonly profile?: WorkflowQualityProfile;
  }): WorkflowQualityProfilePresence {
    return new WorkflowQualityProfilePresence(
      input.declarationId,
      input.profile ? cloneProfile(input.profile) : undefined,
    );
  }

  profile(): WorkflowQualityProfile {
    if (!this.profileValue) {
      throw new Error(`QualityProfile not found: ${this.declarationIdValue}`);
    }

    return cloneProfile(this.profileValue);
  }
}

export interface QualityProfileStateSnapshot {
  readonly hasBlockingSignals: boolean;
  readonly isImprovable: boolean;
  readonly blockingSignalIds: readonly HarnessMetricId[];
  readonly pendingProposalIds: readonly string[];
}

export type QualityProfileAssessmentSnapshot = QualityProfileStateSnapshot;

export interface QualityProfileObservationHistorySnapshot {
  readonly observations: readonly WorkflowObservation[];
  readonly observationCount: number;
  readonly runIds: readonly string[];
  readonly latestRunId?: string;
  readonly latestCapturedAt?: Date;
  readonly completedCount: number;
  readonly errorCount: number;
}

export interface QualityProfileSignalReviewSnapshot {
  readonly signals: readonly QualitySignal[];
  readonly signalCount: number;
  readonly metricIds: readonly HarnessMetricId[];
  readonly failingMetricIds: readonly HarnessMetricId[];
  readonly warningMetricIds: readonly HarnessMetricId[];
  readonly passingMetricIds: readonly HarnessMetricId[];
}

export interface QualityProfileGateReviewSnapshot {
  readonly gates: readonly QualityGate[];
  readonly gateCount: number;
  readonly gateIds: readonly string[];
  readonly gateKinds: readonly QualityGate['kind'][];
  readonly triggeredMetricIds: readonly HarnessMetricId[];
}

export interface QualityProfileProposalInventorySnapshot {
  readonly proposals: readonly ImprovementProposal[];
  readonly proposalCount: number;
  readonly proposalIds: readonly string[];
  readonly pendingProposalIds: readonly string[];
  readonly acceptedProposalIds: readonly string[];
  readonly rejectedProposalIds: readonly string[];
}

export interface QualityProfileAssessmentBasisSnapshot {
  readonly signalReview: QualityProfileSignalReviewSnapshot;
  readonly settleableProposals: SettleableImprovementProposalsSnapshot;
  readonly blockingSignalIds: readonly HarnessMetricId[];
  readonly pendingProposalIds: readonly string[];
}

export class ImprovementProposalIdentity {
  private constructor(private readonly value: string) {}

  static from(input: {
    readonly declarationId: string;
    readonly metricId: HarnessMetricId;
    readonly target: ImprovementTarget;
  }): ImprovementProposalIdentity {
    return new ImprovementProposalIdentity([
      'prop',
      stableIdentityPart(input.declarationId),
      stableIdentityPart(input.metricId),
      stableIdentityPart(input.target.kind),
      targetIdentityPart(input.target),
    ].filter(Boolean).join('-'));
  }

  id(): string {
    return this.value;
  }
}

export class QualityProfileObservationHistory {
  private constructor(private readonly observationsValue: readonly WorkflowObservation[]) {}

  static from(observations: readonly WorkflowObservation[]): QualityProfileObservationHistory {
    return new QualityProfileObservationHistory(observations.map(cloneObservation));
  }

  observations(): readonly WorkflowObservation[] {
    return this.observationsValue.map(cloneObservation);
  }

  observationCount(): number {
    return this.observationsValue.length;
  }

  runIds(): readonly string[] {
    return this.observationsValue.map(observation => observation.runId);
  }

  latestRunId(): string | undefined {
    return this.observationsValue.at(-1)?.runId;
  }

  latestCapturedAt(): Date | undefined {
    const capturedAt = this.observationsValue.at(-1)?.capturedAt;
    return capturedAt ? new Date(capturedAt) : undefined;
  }

  completedCount(): number {
    return this.observationsWithOutcome('completed').length;
  }

  errorCount(): number {
    return this.observationsWithOutcome('error').length;
  }

  snapshot(): QualityProfileObservationHistorySnapshot {
    const latestCapturedAt = this.latestCapturedAt();
    return {
      observations: this.observations(),
      observationCount: this.observationCount(),
      runIds: this.runIds(),
      latestRunId: this.latestRunId(),
      latestCapturedAt,
      completedCount: this.completedCount(),
      errorCount: this.errorCount(),
    };
  }

  private observationsWithOutcome(outcome: WorkflowObservation['outcome']): readonly WorkflowObservation[] {
    return this.observationsValue.filter(observation => observation.outcome === outcome);
  }
}

export class QualityProfileGateReview {
  private constructor(private readonly gatesValue: readonly QualityGate[]) {}

  static from(gates: readonly QualityGate[]): QualityProfileGateReview {
    return new QualityProfileGateReview(gates.map(cloneGate));
  }

  gates(): readonly QualityGate[] {
    return this.gatesValue.map(cloneGate);
  }

  gateCount(): number {
    return this.gatesValue.length;
  }

  gateIds(): readonly string[] {
    return this.gatesValue.map(gate => gate.id);
  }

  gateKinds(): readonly QualityGate['kind'][] {
    return this.gatesValue.map(gate => gate.kind);
  }

  triggeredMetricIds(): readonly HarnessMetricId[] {
    return this.gatesValue.map(gate => gate.triggeredBy);
  }

  snapshot(): QualityProfileGateReviewSnapshot {
    return {
      gates: this.gates(),
      gateCount: this.gateCount(),
      gateIds: this.gateIds(),
      gateKinds: this.gateKinds(),
      triggeredMetricIds: this.triggeredMetricIds(),
    };
  }
}

export class QualityProfileSignalReview {
  private constructor(private readonly signalsValue: readonly QualitySignal[]) {}

  static from(signals: readonly QualitySignal[]): QualityProfileSignalReview {
    return new QualityProfileSignalReview(signals.map(cloneSignal));
  }

  signals(): readonly QualitySignal[] {
    return this.signalsValue.map(cloneSignal);
  }

  signalCount(): number {
    return this.signalsValue.length;
  }

  metricIds(): readonly HarnessMetricId[] {
    return this.signalsValue.map(signal => signal.metricId);
  }

  failingMetricIds(): readonly HarnessMetricId[] {
    return this.metricIdsForStatus('fail');
  }

  warningMetricIds(): readonly HarnessMetricId[] {
    return this.metricIdsForStatus('warn');
  }

  passingMetricIds(): readonly HarnessMetricId[] {
    return this.metricIdsForStatus('pass');
  }

  snapshot(): QualityProfileSignalReviewSnapshot {
    return {
      signals: this.signals(),
      signalCount: this.signalCount(),
      metricIds: this.metricIds(),
      failingMetricIds: this.failingMetricIds(),
      warningMetricIds: this.warningMetricIds(),
      passingMetricIds: this.passingMetricIds(),
    };
  }

  private metricIdsForStatus(status: SignalStatus): readonly HarnessMetricId[] {
    return this.signalsWithStatus(status).map(signal => signal.metricId);
  }

  private signalsWithStatus(status: SignalStatus): readonly QualitySignal[] {
    return this.signalsValue.filter(signal => signal.status === status);
  }
}

export class QualityProfileProposalInventory {
  private constructor(private readonly proposalsValue: readonly ImprovementProposal[]) {}

  static from(proposals: readonly ImprovementProposal[]): QualityProfileProposalInventory {
    return new QualityProfileProposalInventory(proposals.map(cloneProposal));
  }

  proposals(): readonly ImprovementProposal[] {
    return this.proposalsValue.map(cloneProposal);
  }

  proposalCount(): number {
    return this.proposalsValue.length;
  }

  proposalIds(): readonly string[] {
    return this.proposalsValue.map(proposal => proposal.id);
  }

  pendingProposalIds(): readonly string[] {
    return this.proposalIdsForStatus('pending');
  }

  acceptedProposalIds(): readonly string[] {
    return this.proposalIdsForStatus('accepted');
  }

  rejectedProposalIds(): readonly string[] {
    return this.proposalIdsForStatus('rejected');
  }

  snapshot(): QualityProfileProposalInventorySnapshot {
    return {
      proposals: this.proposals(),
      proposalCount: this.proposalCount(),
      proposalIds: this.proposalIds(),
      pendingProposalIds: this.pendingProposalIds(),
      acceptedProposalIds: this.acceptedProposalIds(),
      rejectedProposalIds: this.rejectedProposalIds(),
    };
  }

  private proposalIdsForStatus(status: ImprovementProposal['status']): readonly string[] {
    return this.proposalsWithStatus(status).map(proposal => proposal.id);
  }

  private proposalsWithStatus(status: ImprovementProposal['status']): readonly ImprovementProposal[] {
    return this.proposalsValue.filter(proposal => proposal.status === status);
  }
}

export interface QualityProfileProposalSelectionSnapshot {
  readonly profileId: string;
  readonly declarationId: string;
  readonly proposalId: string;
  readonly containsProposal: boolean;
  readonly proposal?: ImprovementProposal;
}

export class QualityProfileProposalSelection {
  private constructor(
    private readonly profileValue: WorkflowQualityProfile,
    private readonly proposalIdValue: string,
    private readonly proposalValue?: ImprovementProposal,
  ) {}

  static from(input: {
    readonly profile: WorkflowQualityProfile;
    readonly proposalId: string;
    readonly proposal?: ImprovementProposal;
  }): QualityProfileProposalSelection {
    return new QualityProfileProposalSelection(
      cloneProfile(input.profile),
      input.proposalId,
      input.proposal ? cloneProposal(input.proposal) : undefined,
    );
  }

  containsProposal(): boolean {
    return this.proposalValue !== undefined;
  }

  profile(): WorkflowQualityProfile {
    return cloneProfile(this.profileValue);
  }

  proposal(): ImprovementProposal {
    if (!this.proposalValue) {
      throw new Error(`Proposal not found: ${this.proposalIdValue}`);
    }
    return cloneProposal(this.proposalValue);
  }

  snapshot(): QualityProfileProposalSelectionSnapshot {
    return {
      profileId: this.profileValue.id,
      declarationId: this.profileValue.declarationId,
      proposalId: this.proposalIdValue,
      containsProposal: this.containsProposal(),
      proposal: this.proposalValue ? cloneProposal(this.proposalValue) : undefined,
    };
  }
}

export interface QualityProfileProposalSearchSnapshot {
  readonly proposalId: string;
  readonly containsProposal: boolean;
  readonly selection?: QualityProfileProposalSelectionSnapshot;
}

export class QualityProfileProposalSearch {
  private constructor(
    private readonly proposalIdValue: string,
    private readonly selectionValue?: QualityProfileProposalSelection,
  ) {}

  static found(selection: QualityProfileProposalSelection): QualityProfileProposalSearch {
    return new QualityProfileProposalSearch(selection.snapshot().proposalId, selection);
  }

  static missing(proposalId: string): QualityProfileProposalSearch {
    return new QualityProfileProposalSearch(proposalId);
  }

  containsProposal(): boolean {
    return this.selectionValue?.containsProposal() ?? false;
  }

  selection(): QualityProfileProposalSelection {
    if (!this.selectionValue) {
      throw new Error(`Proposal not found: ${this.proposalIdValue}`);
    }
    return this.selectionValue;
  }

  profile(): WorkflowQualityProfile {
    return this.selection().profile();
  }

  proposal(): ImprovementProposal {
    return this.selection().proposal();
  }

  snapshot(): QualityProfileProposalSearchSnapshot {
    return {
      proposalId: this.proposalIdValue,
      containsProposal: this.containsProposal(),
      selection: this.selectionValue?.snapshot(),
    };
  }
}

export class QualityProfileProposalIndex {
  private constructor(private readonly profilesValue: readonly WorkflowQualityProfile[]) {}

  static from(profiles: readonly WorkflowQualityProfile[]): QualityProfileProposalIndex {
    return new QualityProfileProposalIndex(profiles.map(cloneProfile));
  }

  find(proposalId: string): QualityProfileProposalSearch {
    for (const profile of this.profilesValue) {
      const selection = QualityProfile.rehydrate(profile).proposalSelection(proposalId);
      if (selection.containsProposal()) {
        return QualityProfileProposalSearch.found(selection);
      }
    }

    return QualityProfileProposalSearch.missing(proposalId);
  }
}

export interface AcceptedImprovementProposalSnapshot {
  readonly proposalId: string;
  readonly isAccepted: boolean;
  readonly proposal?: ImprovementProposal;
}

export class AcceptedImprovementProposal {
  private constructor(
    private readonly proposalIdValue: string,
    private readonly proposalValue?: ImprovementProposal,
  ) {}

  static from(input: {
    readonly proposalId: string;
    readonly proposal?: ImprovementProposal;
  }): AcceptedImprovementProposal {
    const accepted = input.proposal && Proposal.rehydrate(input.proposal).settlement().canApply()
      ? cloneProposal(input.proposal)
      : undefined;
    return new AcceptedImprovementProposal(input.proposalId, accepted);
  }

  isAccepted(): boolean {
    return this.proposalValue !== undefined;
  }

  proposal(): ImprovementProposal {
    if (!this.proposalValue) {
      throw new Error(`Accepted improvement proposal not found: ${this.proposalIdValue}`);
    }
    return cloneProposal(this.proposalValue);
  }

  proposalProfile(): ProposalProfile {
    return ProposalProfile.from(this.proposal());
  }

  snapshot(): AcceptedImprovementProposalSnapshot {
    return {
      proposalId: this.proposalIdValue,
      isAccepted: this.isAccepted(),
      proposal: this.proposalValue ? cloneProposal(this.proposalValue) : undefined,
    };
  }
}

export interface QualityProfileProposalChangesSnapshot {
  readonly createdProposals: readonly ImprovementProposal[];
}

export class QualityProfileProposalChanges {
  private constructor(private readonly createdProposalsValue: readonly ImprovementProposal[]) {}

  static between(input: {
    readonly previous: WorkflowQualityProfile;
    readonly current: WorkflowQualityProfile;
  }): QualityProfileProposalChanges {
    const previousIds = new Set(input.previous.proposals.map(proposal => proposal.id));
    return new QualityProfileProposalChanges(
      QualityProfileProposalChanges.createdProposalSnapshots(input.current.proposals, previousIds),
    );
  }

  createdProposals(): readonly ImprovementProposal[] {
    return this.createdProposalsValue.map(cloneProposal);
  }

  snapshot(): QualityProfileProposalChangesSnapshot {
    return {
      createdProposals: this.createdProposals(),
    };
  }

  private static createdProposalSnapshots(
    currentProposals: readonly ImprovementProposal[],
    previousIds: ReadonlySet<string>,
  ): readonly ImprovementProposal[] {
    return currentProposals
      .filter(proposal => !previousIds.has(proposal.id))
      .map(cloneProposal);
  }
}

export interface SettleableImprovementProposalsSnapshot {
  readonly proposals: readonly ImprovementProposal[];
  readonly proposalIds: readonly string[];
}

export class SettleableImprovementProposals {
  private constructor(private readonly proposalsValue: readonly ImprovementProposal[]) {}

  static from(proposals: readonly ImprovementProposal[]): SettleableImprovementProposals {
    return new SettleableImprovementProposals(
      SettleableImprovementProposals.settleableProposalSnapshots(proposals),
    );
  }

  isEmpty(): boolean {
    return this.proposalsValue.length === 0;
  }

  proposals(): readonly ImprovementProposal[] {
    return this.proposalsValue.map(cloneProposal);
  }

  proposalIds(): readonly string[] {
    return this.proposalsValue.map(proposal => proposal.id);
  }

  includesSignal(metricId: HarnessMetricId): boolean {
    return this.proposalsValue.some(proposal => proposal.signalIds.includes(metricId));
  }

  snapshot(): SettleableImprovementProposalsSnapshot {
    return {
      proposals: this.proposals(),
      proposalIds: this.proposalIds(),
    };
  }

  private static settleableProposalSnapshots(
    proposals: readonly ImprovementProposal[],
  ): readonly ImprovementProposal[] {
    return proposals
      .filter(proposal => SettleableImprovementProposals.canSettleProposal(proposal))
      .map(cloneProposal);
  }

  private static canSettleProposal(proposal: ImprovementProposal): boolean {
    return Proposal.rehydrate(proposal).settlement().canSettle();
  }
}

export class QualityProfileAssessmentBasis {
  private constructor(
    private readonly signalReviewValue: QualityProfileSignalReview,
    private readonly settleableProposalsValue: SettleableImprovementProposals,
  ) {}

  static from(input: {
    readonly signals: readonly QualitySignal[];
    readonly proposals: readonly ImprovementProposal[];
  }): QualityProfileAssessmentBasis {
    return QualityProfileAssessmentBasis.fromMaterials({
      signalReview: QualityProfileSignalReview.from(input.signals),
      settleableProposals: SettleableImprovementProposals.from(input.proposals),
    });
  }

  static fromMaterials(input: {
    readonly signalReview: QualityProfileSignalReview;
    readonly settleableProposals: SettleableImprovementProposals;
  }): QualityProfileAssessmentBasis {
    return new QualityProfileAssessmentBasis(input.signalReview, input.settleableProposals);
  }

  hasBlockingSignals(): boolean {
    return this.blockingSignalIds().length > 0;
  }

  isImprovable(): boolean {
    return !this.settleableProposalsValue.isEmpty();
  }

  blockingSignalIds(): readonly HarnessMetricId[] {
    return this.signalReviewValue.failingMetricIds();
  }

  pendingProposalIds(): readonly string[] {
    return this.settleableProposalsValue.proposalIds();
  }

  snapshot(): QualityProfileAssessmentBasisSnapshot {
    return {
      signalReview: this.signalReviewValue.snapshot(),
      settleableProposals: this.settleableProposalsValue.snapshot(),
      blockingSignalIds: this.blockingSignalIds(),
      pendingProposalIds: this.pendingProposalIds(),
    };
  }
}

export class QualityProfileAssessment {
  private constructor(private readonly basisValue: QualityProfileAssessmentBasis) {}

  static from(input: {
    readonly signals: readonly QualitySignal[];
    readonly proposals: readonly ImprovementProposal[];
  }): QualityProfileAssessment {
    return new QualityProfileAssessment(QualityProfileAssessmentBasis.from(input));
  }

  basis(): QualityProfileAssessmentBasis {
    return this.basisValue;
  }

  hasBlockingSignals(): boolean {
    return this.basisValue.hasBlockingSignals();
  }

  isImprovable(): boolean {
    return this.basisValue.isImprovable();
  }

  blockingSignalIds(): readonly HarnessMetricId[] {
    return this.basisValue.blockingSignalIds();
  }

  pendingProposalIds(): readonly string[] {
    return this.basisValue.pendingProposalIds();
  }

  snapshot(): QualityProfileAssessmentSnapshot {
    return {
      hasBlockingSignals: this.hasBlockingSignals(),
      isImprovable: this.isImprovable(),
      blockingSignalIds: this.blockingSignalIds(),
      pendingProposalIds: this.pendingProposalIds(),
    };
  }
}

export class QualityProfileState {
  private constructor(private readonly assessmentValue: QualityProfileAssessment) {}

  static from(input: {
    readonly signals: readonly QualitySignal[];
    readonly proposals: readonly ImprovementProposal[];
  }): QualityProfileState {
    return new QualityProfileState(QualityProfileAssessment.from(input));
  }

  hasBlockingSignals(): boolean {
    return this.assessmentValue.hasBlockingSignals();
  }

  isImprovable(): boolean {
    return this.assessmentValue.isImprovable();
  }

  blockingSignalIds(): readonly HarnessMetricId[] {
    return this.assessmentValue.blockingSignalIds();
  }

  pendingProposalIds(): readonly string[] {
    return this.assessmentValue.pendingProposalIds();
  }

  snapshot(): QualityProfileStateSnapshot {
    return this.assessmentValue.snapshot();
  }
}

const WINDOW_SIZE = 20;

const computeRawValue = (metricId: HarnessMetricId, obs: WorkflowObservation[]): number => {
  if (obs.length === 0) return 0;
  switch (metricId) {
    // Correctness: guardrail 거절 = AI 응답 검증 실패 (guideline.md §2 검증 게이트)
    case 'workflow.needs_review_ratio':
      return obs.reduce((s, o) => s + o.spans.guardrailRejections, 0) / obs.length;

    // Harness Behavior: step당 agent turn 수 (guideline.md §3 실행 경로)
    case 'workflow.avg_prompt_runs_per_step':
      return obs.reduce((s, o) => s + o.spans.agentTurns, 0) / obs.length;

    // Correctness: 실패 도구 호출 수 (guideline.md §4 도구 사용 품질)
    case 'workflow.proposal_validation_failures':
      return obs.reduce((s, o) => s + o.spans.failedToolCalls, 0) / obs.length;

    // Harness Behavior: step당 도구 호출(증거) 수 (metrics.md WORKFLOW evidenceIds)
    case 'workflow.avg_evidence_per_step':
      return obs.reduce((s, o) => s + o.spans.toolCalls, 0) / obs.length;

    // Safety: 완료 결과 비율 (metrics.md feedback → decision 해결률)
    case 'workflow.feedback_resolution_rate': {
      const completed = obs.filter(o => o.outcome === 'completed').length;
      return obs.length > 0 ? completed / obs.length : 0;
    }

    case 'workflow.low_confidence_ratio': {
      const observed = obs.filter(o => o.confidence);
      if (observed.length === 0) return 0;
      const low = observed.filter(o => (
        o.confidence && o.confidence.score < o.confidence.threshold
      )).length;
      return low / observed.length;
    }

    case 'workflow.confidence_recovery_rate': {
      const low = obs.filter(o => (
        o.confidence && o.confidence.score < o.confidence.threshold
      ));
      if (low.length === 0) return 1;
      const recovered = low.filter(o => o.confidence?.recovered).length;
      return recovered / low.length;
    }

    case 'workflow.consensus_approval_ratio': {
      const consensus = obs.filter(o => o.consensus);
      if (consensus.length === 0) return 0;
      const needsApproval = consensus.filter(o => (
        o.consensus?.decision === 'proceed_with_approval'
      )).length;
      return needsApproval / consensus.length;
    }

    case 'workflow.consensus_dissent_count':
      return obs.reduce((s, o) => s + (o.consensus?.dissentCount ?? 0), 0) / obs.length;

    case 'workflow.handoff_package_gap_ratio': {
      const handoffObserved = obs.filter(o => o.context && (
        o.context.handoffPackageCount > 0 || o.context.missingHandoffPackageCount > 0
      ));
      if (handoffObserved.length === 0) return 0;
      const missing = handoffObserved.reduce((sum, o) => sum + (o.context?.missingHandoffPackageCount ?? 0), 0);
      const total = handoffObserved.reduce((sum, o) => (
        sum + (o.context?.handoffPackageCount ?? 0) + (o.context?.missingHandoffPackageCount ?? 0)
      ), 0);
      return total > 0 ? missing / total : 0;
    }

    case 'workflow.runtime_hook_block_rate': {
      const policyObserved = obs.filter(o => o.policy);
      if (policyObserved.length === 0) return 0;
      const blocked = policyObserved.filter(o => (o.policy?.runtimeHookBlocks ?? 0) > 0).length;
      return blocked / policyObserved.length;
    }

    case 'workflow.runtime_hook_avg_duration_ms': {
      const observed = obs.filter(o => (o.policy?.runtimeHookDispatches ?? 0) > 0);
      if (observed.length === 0) return 0;
      const duration = observed.reduce((sum, o) => sum + (o.policy?.runtimeHookDurationMs ?? 0), 0);
      const dispatches = observed.reduce((sum, o) => sum + (o.policy?.runtimeHookDispatches ?? 0), 0);
      return dispatches > 0 ? duration / dispatches : 0;
    }

    case 'workflow.approval_gate_ratio': {
      const policyObserved = obs.filter(o => o.policy);
      if (policyObserved.length === 0) return 0;
      const approvalGated = policyObserved.filter(o => (
        o.outcome === 'approval_required' ||
        (o.policy?.approvalDecisionCount ?? 0) > 0 ||
        (o.policy?.requiredApprovals.length ?? 0) > 0
      )).length;
      return approvalGated / policyObserved.length;
    }

    case 'workflow.context_budget_warning_rate': {
      const contextObserved = obs.filter(o => o.context);
      if (contextObserved.length === 0) return 0;
      const warned = contextObserved.filter(o => (o.context?.overBudgetWarnings ?? 0) > 0).length;
      return warned / contextObserved.length;
    }

    case 'workflow.unresolved_skill_ref_count':
      return obs.reduce((sum, o) => sum + (o.policy?.unresolvedSkillRefs ?? 0), 0) / obs.length;

    case 'workflow.risky_mcp_approval_ratio': {
      const policyObserved = obs.filter(o => o.policy);
      if (policyObserved.length === 0) return 0;
      const risky = policyObserved.filter(o => (o.policy?.riskyMcpApprovals ?? 0) > 0).length;
      return risky / policyObserved.length;
    }

    // Efficiency: 조정(handoff + guardrail) 없이 완료된 agent turn 비율
    // guideline.md §7 비용·성능 — 불필요한 도구 호출 없음
    // metrics.md WORKFLOW: adjustment 없이 완료된 step 비율
    case 'workflow.no_adjustment_step_ratio': {
      const totalTurns = obs.reduce((s, o) => s + Math.max(o.spans.agentTurns, 1), 0);
      const adjustedTurns = obs.reduce(
        (s, o) => s + o.spans.handoffs + o.spans.guardrailRejections,
        0,
      );
      return totalTurns > 0 ? Math.max(0, (totalTurns - adjustedTurns) / totalTurns) : 1;
    }

    default:
      return 0;
  }
};

const parseThresholdValue = (threshold: string): number => {
  const match = threshold.match(/[\d.]+/);
  return match ? parseFloat(match[0]) : 0;
};

const resolveStatus = (value: number, threshold: string): SignalStatus => {
  const t = parseThresholdValue(threshold);
  const isLessThan = threshold.startsWith('<');
  if (isLessThan) {
    return value < t * 0.5 ? 'fail' : value < t ? 'warn' : 'pass';
  }
  return value >= t * 2 ? 'fail' : value >= t ? 'warn' : 'pass';
};

const resolveTrend = (
  obs: WorkflowObservation[],
  metricId: HarnessMetricId,
): SignalTrend => {
  if (obs.length < 4) return 'stable';
  const half = Math.floor(obs.length / 2);
  const older = computeRawValue(metricId, obs.slice(0, half));
  const newer = computeRawValue(metricId, obs.slice(half));
  const delta = newer - older;
  if (Math.abs(delta) < 0.05) return 'stable';
  return delta > 0 ? 'degrading' : 'improving';
};

const tightenedCoordinationLimit = (value: WorkflowDeclaration['policy']['maxCoordination']): WorkflowDeclaration['policy']['maxCoordination'] => {
  if (value === 'unlimited') return 5;
  if (value === 5) return 3;
  if (value === 3) return 2;
  if (value === 2) return 1;
  return 1;
};

export class QualityProfile {
  private readonly observationsValue: WorkflowObservation[];
  private readonly signalsValue: QualitySignal[];
  private readonly gatesValue: QualityGate[];
  private readonly proposalsValue: ImprovementProposal[];

  private constructor(
    private readonly idValue: string,
    private readonly declarationIdValue: string,
    observations: readonly WorkflowObservation[],
    signals: readonly QualitySignal[],
    gates: readonly QualityGate[],
    proposals: readonly ImprovementProposal[],
  ) {
    this.observationsValue = observations.map(cloneObservation);
    this.signalsValue = signals.map(cloneSignal);
    this.gatesValue = gates.map(cloneGate);
    this.proposalsValue = proposals.map(cloneProposal);
  }

  static start(input: {
    readonly id: string;
    readonly declarationId: string;
  }): QualityProfile {
    return new QualityProfile(
      input.id,
      input.declarationId,
      [],
      [],
      [],
      [],
    );
  }

  static forDeclaration(input: {
    readonly declarationId: string;
    readonly profile?: WorkflowQualityProfile;
  }): QualityProfile {
    if (input.profile) {
      return QualityProfile.rehydrate(input.profile);
    }

    return QualityProfile.start({
      id: `qp-${input.declarationId}`,
      declarationId: input.declarationId,
    });
  }

  static rehydrate(snapshot: WorkflowQualityProfile): QualityProfile {
    return new QualityProfile(
      snapshot.id,
      snapshot.declarationId,
      snapshot.observations,
      snapshot.signals,
      snapshot.gates,
      snapshot.proposals,
    );
  }

  recordObservation(observation: WorkflowObservation): void {
    this.observationsValue.push(cloneObservation(observation));
    this.trimObservationWindow();
  }

  assess(metrics: readonly HarnessMetricConfig[]): void {
    const enabled = this.enabledWorkflowMetrics(metrics);
    const signals = enabled.map(metric => this.signalFor(metric));
    this.signalsValue.splice(0, this.signalsValue.length, ...signals);
  }

  proposeImprovements(declaration: WorkflowDeclaration): void {
    const proposals = this.improvementProposalsFor(declaration);
    this.proposalsValue.push(...proposals);
  }

  addProposal(proposal: ImprovementProposal): void {
    this.proposalsValue.push(cloneProposal(proposal));
  }

  acceptImprovement(proposalId: string): void {
    const proposal = this.requireProposal(proposalId);
    const root = Proposal.rehydrate(proposal);
    root.accept();
    this.replaceProposal(root.snapshot());
  }

  markImprovementApplied(proposalId: string): void {
    const proposal = this.findProposal(proposalId);
    if (proposal === undefined) return;

    const root = Proposal.rehydrate(proposal);
    root.markApplied();
    this.replaceProposal(root.snapshot());
  }

  markImprovementRolledBack(proposalId: string): void {
    const proposal = this.findProposal(proposalId);
    if (proposal === undefined) return;

    const root = Proposal.rehydrate(proposal);
    root.markRolledBack();
    this.replaceProposal(root.snapshot());
  }

  addGate(gate: QualityGate): void {
    this.gatesValue.push(cloneGate(gate));
  }

  assessment(): QualityProfileAssessment {
    return QualityProfileAssessment.from({
      signals: this.signalsValue,
      proposals: this.proposalsValue,
    });
  }

  state(): QualityProfileState {
    return QualityProfileState.from({
      signals: this.signalsValue,
      proposals: this.proposalsValue,
    });
  }

  proposalSelection(proposalId: string): QualityProfileProposalSelection {
    return QualityProfileProposalSelection.from({
      profile: this.snapshot(),
      proposalId,
      proposal: this.findProposal(proposalId),
    });
  }

  acceptedImprovement(proposalId: string): AcceptedImprovementProposal {
    return AcceptedImprovementProposal.from({
      proposalId,
      proposal: this.findProposal(proposalId),
    });
  }

  proposalChangesSince(previous: WorkflowQualityProfile): QualityProfileProposalChanges {
    return QualityProfileProposalChanges.between({
      previous,
      current: this.snapshot(),
    });
  }

  settleableProposals(): SettleableImprovementProposals {
    return SettleableImprovementProposals.from(this.proposalsValue);
  }

  observationHistory(): QualityProfileObservationHistory {
    return QualityProfileObservationHistory.from(this.observationsValue);
  }

  observationsSnapshot(): readonly WorkflowObservation[] {
    return this.observationHistory().observations();
  }

  signalReview(): QualityProfileSignalReview {
    return QualityProfileSignalReview.from(this.signalsValue);
  }

  signalsSnapshot(): readonly QualitySignal[] {
    return this.signalReview().signals();
  }

  gateReview(): QualityProfileGateReview {
    return QualityProfileGateReview.from(this.gatesValue);
  }

  gatesSnapshot(): readonly QualityGate[] {
    return this.gateReview().gates();
  }

  proposalInventory(): QualityProfileProposalInventory {
    return QualityProfileProposalInventory.from(this.proposalsValue);
  }

  proposalsSnapshot(): readonly ImprovementProposal[] {
    return this.proposalInventory().proposals();
  }

  snapshot(): WorkflowQualityProfile {
    return {
      id: this.idValue,
      declarationId: this.declarationIdValue,
      observations: [...this.observationsSnapshot()],
      signals: [...this.signalsSnapshot()],
      gates: [...this.gatesSnapshot()],
      proposals: [...this.proposalsSnapshot()],
    };
  }

  private trimObservationWindow(): void {
    if (this.observationsValue.length <= WINDOW_SIZE) return;
    this.observationsValue.splice(0, this.observationsValue.length - WINDOW_SIZE);
  }

  private signalFor(metric: HarnessMetricConfig): QualitySignal {
    const value = computeRawValue(metric.id, this.observationsValue);
    const threshold = metric.warnThresholdOverride ?? metric.defaultWarnThreshold;
    return {
      metricId: metric.id,
      gate: metric.gate,
      currentValue: value,
      threshold,
      status: resolveStatus(value, threshold),
      trend: resolveTrend(this.observationsValue, metric.id),
      observationCount: this.observationsValue.length,
    };
  }

  private enabledWorkflowMetrics(metrics: readonly HarnessMetricConfig[]): readonly HarnessMetricConfig[] {
    return metrics.filter(metric => metric.enabled && metric.mod === 'WORKFLOW');
  }

  private improvementProposalsFor(declaration: WorkflowDeclaration): readonly ImprovementProposal[] {
    const proposals: ImprovementProposal[] = [];

    for (const rule of RULES) {
      const signal = this.findSignal(rule.metricId);
      if (!signal || !rule.condition(signal)) continue;
      if (this.hasPendingProposalFor(rule.metricId)) continue;
      const target = rule.makeTarget(signal, declaration);

      proposals.push(Proposal.propose({
        id: ImprovementProposalIdentity.from({
          declarationId: declaration.id,
          metricId: rule.metricId,
          target,
        }).id(),
        signals: [signal],
        target,
        confidence: rule.confidence,
      }).snapshot());
    }

    return proposals;
  }

  private findSignal(metricId: HarnessMetricId): QualitySignal | undefined {
    return this.signalsValue.find(signal => signal.metricId === metricId);
  }

  private hasPendingProposalFor(metricId: HarnessMetricId): boolean {
    return this.settleableProposals().includesSignal(metricId);
  }

  private findProposal(proposalId: string): ImprovementProposal | undefined {
    return this.proposalsValue.find(proposal => proposal.id === proposalId);
  }

  private requireProposal(proposalId: string): ImprovementProposal {
    const proposal = this.findProposal(proposalId);
    if (!proposal) {
      throw new Error(`Proposal not found: ${proposalId}`);
    }
    return proposal;
  }

  private replaceProposal(proposal: ImprovementProposal): void {
    const index = this.proposalsValue.findIndex(candidate => candidate.id === proposal.id);
    if (index === -1) return;
    this.proposalsValue.splice(index, 1, cloneProposal(proposal));
  }
}

const cloneObservation = (observation: WorkflowObservation): WorkflowObservation => ({
  ...observation,
  capturedAt: new Date(observation.capturedAt),
  confidence: observation.confidence ? { ...observation.confidence } : undefined,
  consensus: observation.consensus ? { ...observation.consensus } : undefined,
  context: observation.context
    ? {
        ...observation.context,
        handoffContextKinds: [...observation.context.handoffContextKinds],
      }
    : undefined,
  policy: observation.policy
    ? {
        ...observation.policy,
        requiredApprovals: [...observation.policy.requiredApprovals],
        blockedCapabilities: [...observation.policy.blockedCapabilities],
        selectedAgentIds: observation.policy.selectedAgentIds
          ? [...observation.policy.selectedAgentIds]
          : undefined,
        routeRequiredActions: observation.policy.routeRequiredActions
          ? [...observation.policy.routeRequiredActions]
          : undefined,
        resumeEvidenceRefs: observation.policy.resumeEvidenceRefs
          ? [...observation.policy.resumeEvidenceRefs]
          : undefined,
        planningOnlySkillPackageRefs: observation.policy.planningOnlySkillPackageRefs
          ? [...observation.policy.planningOnlySkillPackageRefs]
          : undefined,
      }
    : undefined,
  spans: { ...observation.spans },
});

const stableIdentityPart = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const targetIdentityPart = (target: ImprovementTarget): string => {
  if (target.kind === 'agent_instruction') {
    return stableIdentityPart(target.agentId);
  }

  if (target.kind === 'quality_gate') {
    return stableIdentityPart(`${target.agentId}-${target.gate.kind}`);
  }

  if (target.kind === 'route_governance_policy' || target.kind === 'validation_depth') {
    return stableIdentityPart(`${target.ownerModule}-${target.current}-${target.suggested}`);
  }

  if (target.kind === 'loop_skill_package') {
    return stableIdentityPart(`${target.ownerModule}-${target.skillPackageRef}`);
  }

  if (target.kind === 'observation_schema') {
    return stableIdentityPart(`${target.ownerModule}-${target.field}`);
  }

  return stableIdentityPart(`${target.declarationId}-${target.field}`);
};

const cloneSignal = (signal: QualitySignal): QualitySignal => ({ ...signal });

const cloneGate = (gate: QualityGate): QualityGate => ({
  ...gate,
  config: cloneRecord(gate.config),
});

const cloneProposal = (proposal: ImprovementProposal): ImprovementProposal =>
  Proposal.rehydrate(proposal).snapshot();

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

const cloneProfile = (profile: WorkflowQualityProfile): WorkflowQualityProfile => ({
  id: profile.id,
  declarationId: profile.declarationId,
  observations: profile.observations.map(cloneObservation),
  signals: profile.signals.map(cloneSignal),
  gates: profile.gates.map(cloneGate),
  proposals: profile.proposals.map(cloneProposal),
});

export const observationRecorded = (
  profile: WorkflowQualityProfile,
  obs: WorkflowObservation,
): WorkflowQualityProfile => {
  const root = QualityProfile.rehydrate(profile);
  root.recordObservation(obs);
  return root.snapshot();
};

export const assessQuality = (
  profile: WorkflowQualityProfile,
  metrics: HarnessMetricConfig[],
): WorkflowQualityProfile => {
  const root = QualityProfile.rehydrate(profile);
  root.assess(metrics);
  return root.snapshot();
};

type ImprovementRule = {
  metricId: HarnessMetricId;
  condition: (signal: QualitySignal) => boolean;
  makeTarget: (signal: QualitySignal, decl: WorkflowDeclaration) => ImprovementTarget;
  confidence: number;
};

const RULES: ImprovementRule[] = [
  {
    metricId: 'workflow.needs_review_ratio',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'quality_gate',
      agentId: decl.toAgentId,
      gate: {
        id: `gate-output-${decl.id}`,
        kind: 'output_format',
        agentId: decl.toAgentId,
        triggeredBy: s.metricId,
        config: {},
      },
      rationale: `needs_review_ratio ${(s.currentValue * 100).toFixed(1)}% → OutputGuardrail(output_format) 추가`,
    }),
    confidence: 80,
  },
  {
    metricId: 'workflow.avg_prompt_runs_per_step',
    condition: s => s.status !== 'pass',
    makeTarget: (_s, decl) => ({
      kind: 'agent_instruction',
      agentId: decl.fromAgentId,
      appendix: '동일한 접근 방법으로 실패한 경우 다른 방법을 시도하세요. 반복 실행을 최소화하세요.',
      rationale: 'avg_prompt_runs_per_step 초과 — LoopDetection 지침 추가',
    }),
    confidence: 85,
  },
  {
    metricId: 'workflow.feedback_resolution_rate',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'workflow_spec',
      declarationId: decl.id,
      field: 'trigger',
      current: decl.spec.trigger,
      suggested: 'approval_required',
      rationale: `feedback_resolution_rate ${(s.currentValue * 100).toFixed(0)}% → trigger를 approval_required로 변경`,
    }),
    confidence: 75,
  },
  {
    metricId: 'workflow.handoff_package_gap_ratio',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'workflow_spec',
      declarationId: decl.id,
      field: 'context',
      current: decl.spec.context,
      suggested: 'recent_outputs',
      rationale: `handoff_package_gap_ratio ${(s.currentValue * 100).toFixed(1)}% → handoff initial context package를 recent_outputs 중심 계약으로 고정`,
    }),
    confidence: 82,
  },
  {
    metricId: 'workflow.runtime_hook_block_rate',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'agent_instruction',
      agentId: decl.fromAgentId,
      appendix: 'Runtime policy hook이 차단한 capability와 경로를 먼저 확인하고, 승인되지 않은 파일/도구/MCP 사용을 재시도하지 마세요.',
      rationale: `runtime_hook_block_rate ${(s.currentValue * 100).toFixed(1)}% → guardrail 차단을 줄이기 위한 agent instruction 보강`,
    }),
    confidence: 78,
  },
  {
    metricId: 'workflow.runtime_hook_avg_duration_ms',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'execution_policy',
      declarationId: decl.id,
      field: 'maxCoordination',
      current: String(decl.policy.maxCoordination),
      suggested: String(tightenedCoordinationLimit(decl.policy.maxCoordination)),
      rationale: `runtime_hook_avg_duration_ms ${s.currentValue.toFixed(1)}ms → hook dispatcher 비용을 낮추도록 coordination/hook surface 축소`,
    }),
    confidence: 68,
  },
  {
    metricId: 'workflow.approval_gate_ratio',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'execution_policy',
      declarationId: decl.id,
      field: 'maxCoordination',
      current: String(decl.policy.maxCoordination),
      suggested: String(tightenedCoordinationLimit(decl.policy.maxCoordination)),
      rationale: `approval_gate_ratio ${(s.currentValue * 100).toFixed(1)}% → 반복 승인 게이트를 줄이도록 coordination budget 축소`,
    }),
    confidence: 70,
  },
  {
    metricId: 'workflow.context_budget_warning_rate',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'workflow_spec',
      declarationId: decl.id,
      field: 'context',
      current: decl.spec.context,
      suggested: 'token_8k',
      rationale: `context_budget_warning_rate ${(s.currentValue * 100).toFixed(1)}% → full context 대신 token_8k 중심 handoff로 축약`,
    }),
    confidence: 76,
  },
  {
    metricId: 'workflow.unresolved_skill_ref_count',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'agent_instruction',
      agentId: decl.fromAgentId,
      appendix: '선택된 skill의 descriptor/package reference가 없으면 해당 skill을 실행했다고 가정하지 말고, 필요한 skill 등록 또는 대체 작업 절차를 먼저 요청하세요.',
      rationale: `unresolved_skill_ref_count ${s.currentValue.toFixed(1)} → stale/unresolved skill ref 정비 지침 추가`,
    }),
    confidence: 72,
  },
  {
    metricId: 'workflow.risky_mcp_approval_ratio',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'workflow_spec',
      declarationId: decl.id,
      field: 'trigger',
      current: decl.spec.trigger,
      suggested: 'approval_required',
      rationale: `risky_mcp_approval_ratio ${(s.currentValue * 100).toFixed(1)}% → risky MCP 사용 전 명시 approval gate 요구`,
    }),
    confidence: 80,
  },
  // Efficiency gate: no_adjustment_step_ratio 낮음 → token_budget gate 추가
  // guideline.md §7 비용·성능 — 불필요한 agent 단계 억제
  {
    metricId: 'workflow.no_adjustment_step_ratio',
    condition: s => s.status !== 'pass',
    makeTarget: (s, decl) => ({
      kind: 'quality_gate',
      agentId: decl.fromAgentId,
      gate: {
        id: `gate-token-${decl.id}`,
        kind: 'token_budget' as const,
        agentId: decl.fromAgentId,
        triggeredBy: s.metricId,
        config: { budget: 4000 },
      },
      rationale: `no_adjustment_step_ratio ${(s.currentValue * 100).toFixed(0)}% — token_budget gate 추가로 과도한 agent 반복 억제`,
    }),
    confidence: 65,
  },
];

export const proposeImprovements = (
  profile: WorkflowQualityProfile,
  decl: WorkflowDeclaration,
): WorkflowQualityProfile => {
  const root = QualityProfile.rehydrate(profile);
  root.proposeImprovements(decl);
  return root.snapshot();
};

export const proposalAddedToProfile = (
  profile: WorkflowQualityProfile,
  proposal: ImprovementProposal,
): WorkflowQualityProfile => {
  const root = QualityProfile.rehydrate(profile);
  root.addProposal(proposal);
  return root.snapshot();
};

export const improvementApplied = (
  profile: WorkflowQualityProfile,
  proposalId: string,
): WorkflowQualityProfile => {
  const root = QualityProfile.rehydrate(profile);
  root.markImprovementApplied(proposalId);
  return root.snapshot();
};

export const gateAdded = (
  profile: WorkflowQualityProfile,
  gate: QualityGate,
): WorkflowQualityProfile => {
  const root = QualityProfile.rehydrate(profile);
  root.addGate(gate);
  return root.snapshot();
};

export const hasBlockingSignals = (profile: WorkflowQualityProfile): boolean =>
  QualityProfile.rehydrate(profile).assessment().hasBlockingSignals();

export const isImprovable = (profile: WorkflowQualityProfile): boolean =>
  QualityProfile.rehydrate(profile).assessment().isImprovable();
