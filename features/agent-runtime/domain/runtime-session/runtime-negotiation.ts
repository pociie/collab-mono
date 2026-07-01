import {
  GateGuardrailDecisionPosture,
} from '../decision-gate/index.js';

export type RuntimeNegotiationSessionKind =
  | 'permission_gate'
  | 'context_request'
  | 'agent_disagreement'
  | 'scope_adjustment'
  | 'tool_policy_adjustment'
  | 'handoff_review';

export type RuntimeNegotiationDecisionOwner =
  | 'user'
  | 'orchestrator'
  | 'quorum'
  | 'policy';

export type RuntimeNegotiationProposalStance =
  | 'approve'
  | 'reject'
  | 'request_context'
  | 'modify_scope'
  | 'defer';

export type RuntimeNegotiationStanceReason =
  | 'consensus_stop'
  | 'consensus_requests_context'
  | 'consensus_approval'
  | 'blocking_policy_evidence'
  | 'output_error'
  | 'missing_context_evidence'
  | 'scope_mismatch_evidence'
  | 'approval_or_risk_evidence'
  | 'output_acceptable';

export type RuntimeNegotiationEvidenceKind =
  | 'missing_context'
  | 'approval_required'
  | 'scope_mismatch'
  | 'policy_blocked'
  | 'agent_disagreement'
  | 'risk_unresolved'
  | 'output_ready'
  | 'output_error';

export interface RuntimeNegotiationEvidence {
  readonly kind: RuntimeNegotiationEvidenceKind;
  readonly source: 'trigger' | 'consensus' | 'guardrail' | 'sub_agent_output' | 'runtime_trace';
  readonly severity?: 'info' | 'warning' | 'blocking';
  readonly summary: string;
  readonly traceEventId?: string;
}

export type RuntimeNegotiationResolutionAction =
  | 'promote_to_approval'
  | 'apply_scope_change'
  | 'request_context'
  | 'resume_without_approval'
  | 'reject_and_cancel';

export interface RuntimeNegotiationTrigger {
  readonly kind: RuntimeNegotiationSessionKind;
  readonly summary: string;
  readonly requestedPermissions?: readonly string[];
  readonly risks?: readonly string[];
  readonly evidence?: readonly RuntimeNegotiationEvidence[];
}

export interface RuntimeNegotiationConsensus {
  readonly decision?: string;
  readonly agreementScore?: number;
  readonly recommendations: readonly string[];
  readonly unresolvedRisks?: readonly string[];
}

export interface RuntimeNegotiationGuardrail {
  readonly hookName: string;
  readonly decision: 'allow' | 'warn' | 'block' | string;
  readonly reason?: string;
}

export interface RuntimeNegotiationSource {
  readonly trigger: RuntimeNegotiationTrigger;
  readonly consensus?: RuntimeNegotiationConsensus;
  readonly evidence?: readonly RuntimeNegotiationEvidence[];
  readonly guardrails?: readonly RuntimeNegotiationGuardrail[];
}

export interface RuntimeNegotiationRunOutput {
  readonly kind: string;
  readonly summary: string;
  readonly data?: unknown;
}

export interface RuntimeNegotiationStanceSnapshot {
  readonly stance: RuntimeNegotiationProposalStance;
  readonly reason: RuntimeNegotiationStanceReason;
}

export interface RuntimeNegotiationPolicy {
  actionFor(input: RuntimeNegotiationSource): RuntimeNegotiationResolutionAction;
  ownerFor(input: RuntimeNegotiationSource): RuntimeNegotiationDecisionOwner;
  confidenceFor(input: {
    readonly hasOutput: boolean;
    readonly consensusScore?: number;
    readonly hasRisks: boolean;
  }): number;
}

export class RuntimeNegotiationStance {
  private constructor(private readonly value: RuntimeNegotiationStanceSnapshot) {}

  static of(
    stance: RuntimeNegotiationProposalStance,
    reason: RuntimeNegotiationStanceReason,
  ): RuntimeNegotiationStance {
    return new RuntimeNegotiationStance({ stance, reason });
  }

  stance(): RuntimeNegotiationProposalStance {
    return this.value.stance;
  }

  reason(): RuntimeNegotiationStanceReason {
    return this.value.reason;
  }

  snapshot(): RuntimeNegotiationStanceSnapshot {
    return { ...this.value };
  }
}

export class RuntimeNegotiationEvidencePresence {
  private constructor(private readonly evidence: readonly RuntimeNegotiationEvidence[]) {}

  static from(evidence: readonly RuntimeNegotiationEvidence[]): RuntimeNegotiationEvidencePresence {
    return new RuntimeNegotiationEvidencePresence(evidence.map(cloneEvidence));
  }

  hasKind(kind: RuntimeNegotiationEvidenceKind): boolean {
    return this.evidence.some(evidence => evidence.kind === kind);
  }

  hasBlockingPolicyEvidence(): boolean {
    return this.evidence.some(evidence => (
      evidence.kind === 'policy_blocked' &&
      evidence.severity === 'blocking'
    ));
  }

  riskSummaries(): readonly string[] {
    return this.evidence
      .filter(item => item.kind === 'risk_unresolved')
      .map(item => item.summary);
  }
}

export class RuntimeNegotiationEvidenceSet {
  private constructor(private readonly evidence: readonly RuntimeNegotiationEvidence[]) {}

  static collect(input: RuntimeNegotiationSource): RuntimeNegotiationEvidenceSet {
    const result: RuntimeNegotiationEvidence[] = [
      ...(input.evidence ?? []).map(cloneEvidence),
      ...(input.trigger.evidence ?? []).map(cloneEvidence),
    ];
    RuntimeNegotiationEvidenceSet.appendTriggerEvidence(result, input.trigger);
    RuntimeNegotiationEvidenceSet.appendConsensusEvidence(result, input.consensus);
    RuntimeNegotiationEvidenceSet.appendGuardrailEvidence(result, input.guardrails ?? []);
    return new RuntimeNegotiationEvidenceSet(result);
  }

  forRunOutput(output: RuntimeNegotiationRunOutput | undefined): RuntimeNegotiationEvidenceSet {
    const result = this.evidence.map(cloneEvidence);
    if (output?.kind === 'error') {
      result.push({
        kind: 'output_error',
        source: 'sub_agent_output',
        severity: 'blocking',
        summary: output.summary,
      });
    } else if (output) {
      result.push({
        kind: 'output_ready',
        source: 'sub_agent_output',
        severity: 'info',
        summary: output.summary,
      });
    }
    return new RuntimeNegotiationEvidenceSet(result);
  }

  withEvidence(evidence: readonly RuntimeNegotiationEvidence[] | undefined): RuntimeNegotiationEvidenceSet {
    return new RuntimeNegotiationEvidenceSet([
      ...this.evidence.map(cloneEvidence),
      ...(evidence ?? []).map(cloneEvidence),
    ]);
  }

  risks(input: {
    readonly triggerRisks?: readonly string[];
    readonly consensusRisks?: readonly string[];
  } = {}): readonly string[] {
    return this.proposalRisks(input).riskItems();
  }

  proposalRisks(input: {
    readonly triggerRisks?: readonly string[];
    readonly consensusRisks?: readonly string[];
  } = {}): RuntimeNegotiationProposalRisks {
    const presence = RuntimeNegotiationEvidencePresence.from(this.evidence);

    return RuntimeNegotiationProposalRisks.from([
      ...(input.triggerRisks ?? []),
      ...(input.consensusRisks ?? []),
      ...presence.riskSummaries(),
    ]);
  }

  stanceDecision(input: {
    readonly outputKind?: string;
    readonly consensusDecision?: string;
  }): RuntimeNegotiationStance {
    const presence = RuntimeNegotiationEvidencePresence.from(this.evidence);

    if (input.consensusDecision === 'stop') return RuntimeNegotiationStance.of('reject', 'consensus_stop');
    if (input.consensusDecision === 'request_context') {
      return RuntimeNegotiationStance.of('request_context', 'consensus_requests_context');
    }
    if (input.consensusDecision === 'proceed_with_approval') {
      return RuntimeNegotiationStance.of('approve', 'consensus_approval');
    }
    if (presence.hasBlockingPolicyEvidence()) {
      return RuntimeNegotiationStance.of('reject', 'blocking_policy_evidence');
    }
    if (input.outputKind === 'error') return RuntimeNegotiationStance.of('reject', 'output_error');
    if (presence.hasKind('output_error')) return RuntimeNegotiationStance.of('reject', 'output_error');
    if (presence.hasKind('missing_context')) {
      return RuntimeNegotiationStance.of('request_context', 'missing_context_evidence');
    }
    if (presence.hasKind('scope_mismatch')) {
      return RuntimeNegotiationStance.of('modify_scope', 'scope_mismatch_evidence');
    }
    if (presence.hasKind('approval_required') || presence.hasKind('risk_unresolved')) {
      return RuntimeNegotiationStance.of('defer', 'approval_or_risk_evidence');
    }
    return RuntimeNegotiationStance.of('approve', 'output_acceptable');
  }

  stance(input: {
    readonly outputKind?: string;
    readonly consensusDecision?: string;
  }): RuntimeNegotiationProposalStance {
    return this.stanceDecision(input).stance();
  }

  toArray(): readonly RuntimeNegotiationEvidence[] {
    return this.evidence.map(item => ({ ...item }));
  }

  private static appendTriggerEvidence(
    result: RuntimeNegotiationEvidence[],
    trigger: RuntimeNegotiationTrigger,
  ): void {
    if (trigger.kind === 'context_request') {
      result.push(RuntimeNegotiationEvidenceSet.evidence({
        kind: 'missing_context',
        source: 'trigger',
        severity: 'warning',
        summary: trigger.summary,
      }));
    }
    if (trigger.kind === 'permission_gate' || trigger.kind === 'tool_policy_adjustment') {
      result.push(RuntimeNegotiationEvidenceSet.evidence({
        kind: 'approval_required',
        source: 'trigger',
        severity: 'warning',
        summary: trigger.summary,
      }));
    }
    if (trigger.kind === 'scope_adjustment') {
      result.push(RuntimeNegotiationEvidenceSet.evidence({
        kind: 'scope_mismatch',
        source: 'trigger',
        severity: 'warning',
        summary: trigger.summary,
      }));
    }
    if (trigger.kind === 'agent_disagreement') {
      result.push(RuntimeNegotiationEvidenceSet.evidence({
        kind: 'agent_disagreement',
        source: 'trigger',
        severity: 'warning',
        summary: trigger.summary,
      }));
    }
    const requestedPermissions = RuntimeNegotiationRequestedPermissions.from(trigger.requestedPermissions);
    if (requestedPermissions.hasPermissions()) {
      result.push(RuntimeNegotiationEvidenceSet.evidence({
        kind: 'approval_required',
        source: 'trigger',
        severity: 'warning',
        summary: requestedPermissions.approvalSummary(),
      }));
    }
    for (const risk of trigger.risks ?? []) {
      result.push(RuntimeNegotiationEvidenceSet.evidence({
        kind: 'risk_unresolved',
        source: 'trigger',
        severity: 'warning',
        summary: risk,
      }));
    }
  }

  private static appendConsensusEvidence(
    result: RuntimeNegotiationEvidence[],
    consensus: RuntimeNegotiationConsensus | undefined,
  ): void {
    if (consensus?.decision === 'request_context') {
      result.push(RuntimeNegotiationEvidenceSet.evidence({
        kind: 'missing_context',
        source: 'consensus',
        severity: 'warning',
        summary: RuntimeNegotiationConsensusRecommendationSummary.from(consensus).text(),
      }));
    }
    for (const risk of consensus?.unresolvedRisks ?? []) {
      result.push(RuntimeNegotiationEvidenceSet.evidence({
        kind: 'risk_unresolved',
        source: 'consensus',
        severity: 'warning',
        summary: risk,
      }));
    }
  }

  private static appendGuardrailEvidence(
    result: RuntimeNegotiationEvidence[],
    guardrails: readonly RuntimeNegotiationGuardrail[],
  ): void {
    for (const guardrail of guardrails) {
      const posture = GateGuardrailDecisionPosture.from(guardrail);
      const summary = RuntimeNegotiationGuardrailEvidenceSummary.from(guardrail);
      if (posture.blocksPreparation()) {
        result.push(RuntimeNegotiationEvidenceSet.evidence({
          kind: 'policy_blocked',
          source: 'guardrail',
          severity: 'blocking',
          summary: summary.text(),
        }));
      }
      if (posture.warnsPreparation()) {
        result.push(RuntimeNegotiationEvidenceSet.evidence({
          kind: 'risk_unresolved',
          source: 'guardrail',
          severity: 'warning',
          summary: summary.text(),
        }));
      }
    }
  }

  private static evidence(input: RuntimeNegotiationEvidence): RuntimeNegotiationEvidence {
    return cloneEvidence(input);
  }
}

export interface RuntimeNegotiationParticipantRun {
  readonly id: string;
  readonly label: string;
  readonly evidence?: readonly RuntimeNegotiationEvidence[];
  readonly output?: RuntimeNegotiationRunOutput;
}

export interface RuntimeNegotiationParticipant {
  readonly runId: string;
  readonly label: string;
  readonly role: 'orchestrator' | 'sub_agent' | 'policy' | 'tool';
}

export interface RuntimeNegotiationProposalSnapshot {
  readonly id: string;
  readonly participantRunId: string;
  readonly participantLabel: string;
  readonly stance: RuntimeNegotiationProposalStance;
  readonly confidence: number;
  readonly rationale: string;
  readonly requestedPermissions: readonly string[];
  readonly suggestedChanges?: unknown;
  readonly risks: readonly string[];
  readonly traceEventIds: readonly string[];
  readonly evidence?: readonly RuntimeNegotiationEvidence[];
  readonly createdAt: number;
}

export class RuntimeNegotiationRequestedPermissions {
  private constructor(private readonly values: readonly string[]) {}

  static from(permissions?: readonly string[]): RuntimeNegotiationRequestedPermissions {
    return new RuntimeNegotiationRequestedPermissions([...(permissions ?? [])]);
  }

  hasPermissions(): boolean {
    return this.values.length > 0;
  }

  permissionIds(): readonly string[] {
    return [...this.values];
  }

  approvalSummary(): string {
    return `권한 승인 필요: ${this.values.join(', ')}`;
  }
}

export class RuntimeNegotiationConsensusRecommendationSummary {
  private constructor(private readonly recommendations: readonly string[]) {}

  static from(consensus: RuntimeNegotiationConsensus): RuntimeNegotiationConsensusRecommendationSummary {
    return new RuntimeNegotiationConsensusRecommendationSummary([...consensus.recommendations]);
  }

  text(): string {
    return this.recommendations.join(' ') || 'Consensus requested additional context.';
  }
}

export class RuntimeNegotiationGuardrailEvidenceSummary {
  private constructor(private readonly guardrail: RuntimeNegotiationGuardrail) {}

  static from(guardrail: RuntimeNegotiationGuardrail): RuntimeNegotiationGuardrailEvidenceSummary {
    return new RuntimeNegotiationGuardrailEvidenceSummary({ ...guardrail });
  }

  text(): string {
    return this.guardrail.reason ?? this.guardrail.hookName;
  }
}

export interface RuntimeNegotiationRoundSnapshot {
  readonly id: string;
  readonly index: number;
  readonly status: 'collecting' | 'ready' | 'closed';
  readonly proposals: readonly RuntimeNegotiationProposalSnapshot[];
  readonly summary: string;
  readonly createdAt: number;
  readonly closedAt?: number;
}

export interface RuntimeNegotiationResponseSnapshot {
  readonly id: string;
  readonly responderId: string;
  readonly response: unknown;
  readonly createdAt: number;
}

export interface RuntimeNegotiationSessionSnapshot {
  readonly id: string;
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunIds: readonly string[];
  readonly kind: RuntimeNegotiationSessionKind;
  readonly status: 'open' | 'resolved' | 'rejected' | 'expired';
  readonly title: string;
  readonly summary: string;
  readonly decisionOwner: RuntimeNegotiationDecisionOwner;
  readonly participants: readonly RuntimeNegotiationParticipant[];
  readonly rounds: readonly RuntimeNegotiationRoundSnapshot[];
  readonly responses: readonly RuntimeNegotiationResponseSnapshot[];
  readonly recommendedAction: RuntimeNegotiationResolutionAction;
  readonly consensus?: RuntimeNegotiationConsensus;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly resolvedAt?: number;
}

export interface RuntimeNegotiationOpeningSummarySnapshot {
  readonly decisionOwner: RuntimeNegotiationDecisionOwner;
  readonly recommendedAction: RuntimeNegotiationResolutionAction;
  readonly participantCount: number;
  readonly proposalCount: number;
  readonly requiresUserDecision: boolean;
}

export interface RuntimeNegotiationSessionOpeningInput extends RuntimeNegotiationSource {
  readonly id: string;
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly subAgentRuns: readonly RuntimeNegotiationParticipantRun[];
  readonly trigger: RuntimeNegotiationTrigger & {
    readonly title: string;
  };
  readonly traceEventIds?: readonly string[];
}

const cloneUnknown = (value: unknown): unknown => {
  if (value instanceof Date) {
    return new Date(value.getTime());
  }
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneUnknown(entry)]),
    );
  }
  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';

const cloneEvidence = (evidence: RuntimeNegotiationEvidence): RuntimeNegotiationEvidence => ({
  ...evidence,
});

const cloneRunOutput = (
  output: RuntimeNegotiationRunOutput | undefined,
): RuntimeNegotiationRunOutput | undefined => output
  ? {
      ...output,
      data: cloneUnknown(output.data),
    }
  : undefined;

const cloneTrigger = <TTrigger extends RuntimeNegotiationTrigger>(
  trigger: TTrigger,
): TTrigger => ({
  ...trigger,
  requestedPermissions: trigger.requestedPermissions
    ? [...trigger.requestedPermissions]
    : undefined,
  risks: trigger.risks ? [...trigger.risks] : undefined,
  evidence: trigger.evidence?.map(cloneEvidence),
});

const cloneConsensus = (
  consensus: RuntimeNegotiationConsensus | undefined,
): RuntimeNegotiationConsensus | undefined => {
  if (consensus === undefined) {
    return undefined;
  }

  return {
    ...consensus,
    recommendations: [...consensus.recommendations],
    unresolvedRisks: consensus.unresolvedRisks
      ? [...consensus.unresolvedRisks]
      : undefined,
  };
};

const cloneGuardrail = (
  guardrail: RuntimeNegotiationGuardrail,
): RuntimeNegotiationGuardrail => ({ ...guardrail });

const cloneParticipantRun = (
  run: RuntimeNegotiationParticipantRun,
): RuntimeNegotiationParticipantRun => ({
  ...run,
  evidence: run.evidence?.map(cloneEvidence),
  output: cloneRunOutput(run.output),
});

const cloneSessionOpeningInput = (
  input: RuntimeNegotiationSessionOpeningInput,
): RuntimeNegotiationSessionOpeningInput => ({
  ...input,
  trigger: cloneTrigger(input.trigger),
  consensus: cloneConsensus(input.consensus),
  evidence: input.evidence?.map(cloneEvidence),
  guardrails: input.guardrails?.map(cloneGuardrail),
  subAgentRuns: input.subAgentRuns.map(cloneParticipantRun),
  traceEventIds: input.traceEventIds ? [...input.traceEventIds] : undefined,
});

const cloneProposal = (
  proposal: RuntimeNegotiationProposalSnapshot,
): RuntimeNegotiationProposalSnapshot => ({
  ...proposal,
  requestedPermissions: [...proposal.requestedPermissions],
  risks: [...proposal.risks],
  traceEventIds: [...proposal.traceEventIds],
  evidence: proposal.evidence?.map(item => ({ ...item })),
  suggestedChanges: cloneUnknown(proposal.suggestedChanges),
});

const cloneRound = (
  round: RuntimeNegotiationRoundSnapshot,
): RuntimeNegotiationRoundSnapshot => ({
  ...round,
  proposals: round.proposals.map(cloneProposal),
});

const cloneResponse = (
  response: RuntimeNegotiationResponseSnapshot,
): RuntimeNegotiationResponseSnapshot => ({
  ...response,
  response: cloneUnknown(response.response),
});

const cloneSessionOpening = (
  snapshot: RuntimeNegotiationSessionSnapshot,
): RuntimeNegotiationSessionSnapshot => ({
  ...snapshot,
  subAgentRunIds: [...snapshot.subAgentRunIds],
  participants: snapshot.participants.map(participant => ({ ...participant })),
  rounds: snapshot.rounds.map(cloneRound),
  responses: snapshot.responses.map(cloneResponse),
  consensus: cloneConsensus(snapshot.consensus),
});

export class RuntimeNegotiationOpeningSummary {
  private constructor(private readonly value: RuntimeNegotiationOpeningSummarySnapshot) {}

  static from(snapshot: RuntimeNegotiationSessionSnapshot): RuntimeNegotiationOpeningSummary {
    const metrics = RuntimeNegotiationOpeningMetrics.from(snapshot);

    return new RuntimeNegotiationOpeningSummary({
      decisionOwner: snapshot.decisionOwner,
      recommendedAction: snapshot.recommendedAction,
      participantCount: metrics.participantCount(),
      proposalCount: metrics.proposalCount(),
      requiresUserDecision: metrics.requiresUserDecision(),
    });
  }

  decisionOwner(): RuntimeNegotiationDecisionOwner {
    return this.value.decisionOwner;
  }

  recommendedAction(): RuntimeNegotiationResolutionAction {
    return this.value.recommendedAction;
  }

  participantCount(): number {
    return this.value.participantCount;
  }

  proposalCount(): number {
    return this.value.proposalCount;
  }

  requiresUserDecision(): boolean {
    return this.value.requiresUserDecision;
  }

  snapshot(): RuntimeNegotiationOpeningSummarySnapshot {
    return { ...this.value };
  }
}

export class RuntimeNegotiationOpeningMetrics {
  private constructor(private readonly value: {
    readonly decisionOwner: RuntimeNegotiationDecisionOwner;
    readonly participantCount: number;
    readonly proposalCount: number;
  }) {}

  static from(snapshot: RuntimeNegotiationSessionSnapshot): RuntimeNegotiationOpeningMetrics {
    return new RuntimeNegotiationOpeningMetrics({
      decisionOwner: snapshot.decisionOwner,
      participantCount: snapshot.participants.length,
      proposalCount: snapshot.rounds.reduce((count, round) => count + round.proposals.length, 0),
    });
  }

  participantCount(): number {
    return this.value.participantCount;
  }

  proposalCount(): number {
    return this.value.proposalCount;
  }

  requiresUserDecision(): boolean {
    return this.value.decisionOwner === 'user';
  }

  snapshot(): {
    readonly participantCount: number;
    readonly proposalCount: number;
    readonly requiresUserDecision: boolean;
  } {
    return {
      participantCount: this.participantCount(),
      proposalCount: this.proposalCount(),
      requiresUserDecision: this.requiresUserDecision(),
    };
  }
}

export class RuntimeNegotiationRoundProposalSummary {
  private constructor(private readonly proposalCountValue: number) {}

  static from(
    proposals: readonly RuntimeNegotiationProposalSnapshot[],
  ): RuntimeNegotiationRoundProposalSummary {
    return new RuntimeNegotiationRoundProposalSummary(proposals.length);
  }

  proposalCount(): number {
    return this.proposalCountValue;
  }

  text(): string {
    return this.proposalCountValue > 0
      ? `${this.proposalCountValue}개 agent 의견을 수집했습니다.`
      : '조정에 필요한 agent 의견이 아직 없습니다.';
  }
}

export class RuntimeNegotiationProposalRisks {
  private constructor(private readonly values: readonly string[]) {}

  static from(risks: readonly string[]): RuntimeNegotiationProposalRisks {
    return new RuntimeNegotiationProposalRisks([...new Set(risks)]);
  }

  hasRisks(): boolean {
    return this.values.length > 0;
  }

  riskItems(): readonly string[] {
    return [...this.values];
  }
}

export class RuntimeNegotiationOpeningPlan {
  private constructor(private readonly value: RuntimeNegotiationSessionSnapshot) {}

  static from(snapshot: RuntimeNegotiationSessionSnapshot): RuntimeNegotiationOpeningPlan {
    return new RuntimeNegotiationOpeningPlan(cloneSessionOpening(snapshot));
  }

  openingSummary(): RuntimeNegotiationOpeningSummary {
    return RuntimeNegotiationOpeningSummary.from(this.value);
  }

  decisionOwner(): RuntimeNegotiationDecisionOwner {
    return this.openingSummary().decisionOwner();
  }

  recommendedAction(): RuntimeNegotiationResolutionAction {
    return this.openingSummary().recommendedAction();
  }

  participantCount(): number {
    return this.openingSummary().participantCount();
  }

  proposalCount(): number {
    return this.openingSummary().proposalCount();
  }

  snapshot(): RuntimeNegotiationSessionSnapshot {
    return cloneSessionOpening(this.value);
  }
}

export class RuntimeNegotiationSessionOpening {
  private constructor(
    private readonly input: RuntimeNegotiationSessionOpeningInput,
    private readonly policy: RuntimeNegotiationPolicy,
    private readonly createdAt: number,
  ) {}

  static forRequest(input: {
    readonly source: RuntimeNegotiationSessionOpeningInput;
    readonly policy: RuntimeNegotiationPolicy;
    readonly createdAt: number;
  }): RuntimeNegotiationSessionOpening {
    return new RuntimeNegotiationSessionOpening(
      cloneSessionOpeningInput(input.source),
      input.policy,
      input.createdAt,
    );
  }

  openingPlan(): RuntimeNegotiationOpeningPlan {
    const proposals = this.input.subAgentRuns.map((run, index) => this.proposalForRun(run, index));
    return RuntimeNegotiationOpeningPlan.from({
      id: this.input.id,
      requestRefId: this.input.requestRefId,
      orchestratorRunId: this.input.orchestratorRunId,
      subAgentRunIds: this.input.subAgentRuns.map(run => run.id),
      kind: this.input.trigger.kind,
      status: 'open',
      title: this.input.trigger.title,
      summary: this.input.trigger.summary,
      decisionOwner: this.policy.ownerFor(this.input),
      participants: this.participants(),
      rounds: [this.initialRound(proposals)],
      responses: [],
      recommendedAction: this.policy.actionFor(this.input),
      consensus: this.input.consensus,
      createdAt: this.createdAt,
      updatedAt: this.createdAt,
    });
  }

  snapshot(): RuntimeNegotiationSessionSnapshot {
    return this.openingPlan().snapshot();
  }

  private participants(): readonly RuntimeNegotiationParticipant[] {
    return [
      {
        runId: this.input.orchestratorRunId,
        label: 'Orchestrator',
        role: 'orchestrator',
      },
      ...this.input.subAgentRuns.map(run => ({
        runId: run.id,
        label: run.label,
        role: 'sub_agent' as const,
      })),
    ];
  }

  private initialRound(
    proposals: readonly RuntimeNegotiationProposalSnapshot[],
  ): RuntimeNegotiationRoundSnapshot {
    const proposalSummary = RuntimeNegotiationRoundProposalSummary.from(proposals);

    return {
      id: `${this.input.id}-round-0`,
      index: 0,
      status: 'ready',
      proposals,
      summary: proposalSummary.text(),
      createdAt: this.createdAt,
    };
  }

  private proposalForRun(
    run: RuntimeNegotiationParticipantRun,
    index: number,
  ): RuntimeNegotiationProposalSnapshot {
    const proposalEvidence = RuntimeNegotiationEvidenceSet
      .collect(this.input)
      .withEvidence(run.evidence)
      .forRunOutput(run.output);
    const proposalRisks = proposalEvidence.proposalRisks({
      triggerRisks: this.input.trigger.risks,
      consensusRisks: this.input.consensus?.unresolvedRisks,
    });
    const stance = proposalEvidence.stanceDecision({
      outputKind: run.output?.kind,
      consensusDecision: this.input.consensus?.decision,
    });
    return {
      id: `${this.input.id}-proposal-${index}`,
      participantRunId: run.id,
      participantLabel: run.label,
      stance: stance.stance(),
      confidence: this.policy.confidenceFor({
        hasOutput: Boolean(run.output),
        consensusScore: this.input.consensus?.agreementScore,
        hasRisks: proposalRisks.hasRisks(),
      }),
      rationale: run.output?.summary
        ?? this.input.consensus?.recommendations.join(' ')
        ?? this.input.trigger.summary,
      requestedPermissions: RuntimeNegotiationRequestedPermissions
        .from(this.input.trigger.requestedPermissions)
        .permissionIds(),
      suggestedChanges: run.output?.data,
      risks: proposalRisks.riskItems(),
      traceEventIds: this.input.traceEventIds ?? [],
      evidence: proposalEvidence.toArray(),
      createdAt: this.createdAt,
    };
  }
}

export class RuntimeNegotiationResolutionPolicy implements RuntimeNegotiationPolicy {
  actionFor(input: RuntimeNegotiationSource): RuntimeNegotiationResolutionAction {
    if (input.consensus?.decision === 'stop') return 'reject_and_cancel';
    if (input.consensus?.decision === 'request_context') return 'request_context';
    if (input.trigger.kind === 'context_request') return 'request_context';
    if (input.trigger.kind === 'scope_adjustment') return 'apply_scope_change';
    if (input.trigger.kind === 'permission_gate' || input.trigger.kind === 'tool_policy_adjustment') return 'promote_to_approval';
    if (input.consensus?.decision === 'proceed') return 'resume_without_approval';
    return 'promote_to_approval';
  }

  ownerFor(input: RuntimeNegotiationSource): RuntimeNegotiationDecisionOwner {
    if (input.consensus?.decision === 'stop') return 'policy';
    if (input.trigger.kind === 'agent_disagreement') return 'quorum';
    if (input.trigger.kind === 'handoff_review' || input.trigger.kind === 'context_request') return 'orchestrator';
    return 'user';
  }

  confidenceFor(input: {
    readonly hasOutput: boolean;
    readonly consensusScore?: number;
    readonly hasRisks: boolean;
  }): number {
    const base = input.consensusScore ?? (input.hasOutput ? 0.72 : 0.48);
    const riskPenalty = input.hasRisks ? 0.14 : 0;
    return Math.max(0.1, Math.min(0.98, Math.round((base - riskPenalty) * 100) / 100));
  }
}
