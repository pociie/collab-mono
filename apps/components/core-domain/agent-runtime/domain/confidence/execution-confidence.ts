import type { ConfidenceDimensionId, ConfidenceDimensionScore } from './confidence-dimension.js';

export type ExecutionConfidenceDecision =
  | 'single_agent'
  | 'execute_with_review'
  | 'request_context'
  | 'spawn_agents'
  | 'request_approval'
  | 'stop';

export type ExecutionTaskClass =
  | 'simple_answer'
  | 'document_draft'
  | 'ui_design'
  | 'code_change'
  | 'storage_schema'
  | 'security_sensitive';

export type ExecutionConfidenceTraceStatus = 'running' | 'success' | 'failed';

export type ExecutionConfidenceLowAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export interface ExecutionTaskProfile {
  readonly id?: string;
  readonly taskClass?: ExecutionTaskClass;
  readonly threshold?: number;
  readonly spawnBudgetHint?: number;
  readonly labels?: readonly string[];
}

export interface ExecutionTaskClassInferenceInput {
  readonly intent?: string;
  readonly agentScope?: readonly string[];
  readonly contextRefs?: readonly unknown[];
}

export interface ExecutionTaskClassInferenceSnapshot {
  readonly taskClass: ExecutionTaskClass;
  readonly intent?: string;
  readonly agentScope: readonly string[];
}

export interface ExecutionConfidenceReport {
  readonly score: number;
  readonly threshold: number;
  readonly decision: ExecutionConfidenceDecision;
  readonly dimensions: Readonly<Record<ConfidenceDimensionId, ConfidenceDimensionScore>>;
  readonly spawnBudget: number;
  readonly recommendedAgents: readonly string[];
  readonly requiredApprovals: readonly string[];
  readonly missingContext: readonly string[];
  readonly risks: readonly string[];
  readonly traceSummary: string;
}

export interface ExecutionConfidenceEvidenceSnapshot {
  readonly riskScore: number;
  readonly verifiabilityScore: number;
  readonly contextSufficiencyScore: number;
  readonly domainComplexityScore: number;
  readonly requiredApprovals: readonly string[];
  readonly missingContext: readonly string[];
  readonly risks: readonly string[];
  readonly riskEvidenceIds: readonly string[];
  readonly missingContextEvidenceIds: readonly string[];
}

export interface ExecutionConfidenceGateMaterialSnapshot {
  readonly decision: ExecutionConfidenceDecision;
  readonly score: number;
  readonly threshold: number;
  readonly missingContext: readonly string[];
  readonly risks: readonly string[];
}

export interface ExecutionConfidenceTransitionSummarySnapshot {
  readonly score: number;
  readonly threshold: number;
  readonly decision: string;
  readonly action?: ExecutionConfidenceLowAction;
  readonly recommendedAgents: readonly string[];
}

export interface ExecutionConfidenceDecisionSource {
  decision(): string;
}

export type ExecutionConfidenceDecisionInput =
  | ExecutionConfidenceDecision
  | string
  | ExecutionConfidenceDecisionSource;

export class ExecutionTaskClassInference {
  private constructor(private readonly value: ExecutionTaskClassInferenceSnapshot) {}

  static from(input: ExecutionTaskClassInferenceInput): ExecutionTaskClassInference {
    const agentScope = [...(input.agentScope ?? [])];
    return new ExecutionTaskClassInference({
      taskClass: inferTaskClass({
        intent: input.intent,
        agentScope,
      }),
      intent: input.intent,
      agentScope,
    });
  }

  taskClass(): ExecutionTaskClass {
    return this.value.taskClass;
  }

  snapshot(): ExecutionTaskClassInferenceSnapshot {
    return {
      ...this.value,
      agentScope: [...this.value.agentScope],
    };
  }
}

function inferTaskClass(input: {
  readonly intent?: string;
  readonly agentScope: readonly string[];
}): ExecutionTaskClass {
  if (input.intent === 'workspace_edit') return 'code_change';

  const scope = new Set(input.agentScope);
  if (scope.has('design')) return 'ui_design';
  if (scope.has('doc')) return 'document_draft';
  if (scope.has('data') || scope.has('devops')) return 'storage_schema';

  return input.intent === 'status_query' ? 'simple_answer' : 'code_change';
}

function cloneDimension(
  score: ConfidenceDimensionScore,
): ConfidenceDimensionScore {
  return {
    ...score,
    reasons: [...score.reasons],
  };
}

function cloneReport(report: ExecutionConfidenceReport): ExecutionConfidenceReport {
  return {
    score: report.score,
    threshold: report.threshold,
    decision: report.decision,
    dimensions: Object.fromEntries(
      Object.entries(report.dimensions).map(([id, score]) => [id, cloneDimension(score)]),
    ) as Readonly<Record<ConfidenceDimensionId, ConfidenceDimensionScore>>,
    spawnBudget: report.spawnBudget,
    recommendedAgents: [...report.recommendedAgents],
    requiredApprovals: [...report.requiredApprovals],
    missingContext: [...report.missingContext],
    risks: [...report.risks],
    traceSummary: report.traceSummary,
  };
}

export class ExecutionConfidenceTransitionSummary {
  private constructor(private readonly value: ExecutionConfidenceTransitionSummarySnapshot) {}

  static from(input: {
    readonly score: number;
    readonly threshold: number;
    readonly decision: ExecutionConfidenceDecision | string;
    readonly action?: ExecutionConfidenceLowAction;
    readonly recommendedAgents?: readonly string[];
  }): ExecutionConfidenceTransitionSummary {
    return new ExecutionConfidenceTransitionSummary({
      score: input.score,
      threshold: input.threshold,
      decision: input.decision,
      action: input.action,
      recommendedAgents: [...(input.recommendedAgents ?? [])],
    });
  }

  summary(): string {
    const score = Math.round(this.value.score * 100);
    const threshold = Math.round(this.value.threshold * 100);
    const action = this.actionLabel();
    const agents = this.value.recommendedAgents.length
      ? ` · 후보 ${this.value.recommendedAgents.join(', ')}`
      : '';
    return `신뢰도 ${score}%가 기준 ${threshold}%보다 낮아 ${action}로 전환합니다.${agents}`;
  }

  snapshot(): ExecutionConfidenceTransitionSummarySnapshot {
    return {
      ...this.value,
      recommendedAgents: [...this.value.recommendedAgents],
    };
  }

  private actionLabel(): string {
    if (this.value.action === 'request_context') return '추가 컨텍스트 요청';
    if (this.value.action === 'add_review_agent') return 'Review Agent 추가';
    if (this.value.action === 'request_approval') return '사용자 승인 요청';
    if (this.value.action === 'stop') return '실행 중단 권고';
    return '정책 미지정';
  }
}

export class ExecutionConfidenceGateMaterial {
  private constructor(private readonly value: ExecutionConfidenceGateMaterialSnapshot) {}

  static from(report: ExecutionConfidenceReport): ExecutionConfidenceGateMaterial {
    return new ExecutionConfidenceGateMaterial({
      decision: report.decision,
      score: report.score,
      threshold: report.threshold,
      missingContext: [...report.missingContext],
      risks: [...report.risks],
    });
  }

  decision(): ExecutionConfidenceDecision {
    return this.value.decision;
  }

  score(): number {
    return this.value.score;
  }

  threshold(): number {
    return this.value.threshold;
  }

  missingContext(): readonly string[] {
    return [...this.value.missingContext];
  }

  risks(): readonly string[] {
    return [...this.value.risks];
  }

  snapshot(): ExecutionConfidenceGateMaterialSnapshot {
    return {
      decision: this.value.decision,
      score: this.value.score,
      threshold: this.value.threshold,
      missingContext: this.missingContext(),
      risks: this.risks(),
    };
  }
}

export class ExecutionConfidenceRuntimeStatus {
  private constructor(private readonly statusValue: ExecutionConfidenceTraceStatus) {}

  static from(input: ExecutionConfidenceDecisionInput): ExecutionConfidenceRuntimeStatus {
    const decision = typeof input === 'string' ? input : input.decision();

    if (decision === 'single_agent') {
      return new ExecutionConfidenceRuntimeStatus('success');
    }

    if (decision === 'stop' || decision === 'request_context') {
      return new ExecutionConfidenceRuntimeStatus('failed');
    }

    return new ExecutionConfidenceRuntimeStatus('running');
  }

  value(): ExecutionConfidenceTraceStatus {
    return this.statusValue;
  }

  running(): boolean {
    return this.statusValue === 'running';
  }

  success(): boolean {
    return this.statusValue === 'success';
  }

  failed(): boolean {
    return this.statusValue === 'failed';
  }
}

export class ExecutionConfidenceEvidence {
  private constructor(private readonly value: ExecutionConfidenceEvidenceSnapshot) {}

  static from(report: ExecutionConfidenceReport): ExecutionConfidenceEvidence {
    return new ExecutionConfidenceEvidence({
      riskScore: report.dimensions.risk.score,
      verifiabilityScore: report.dimensions.verifiability.score,
      contextSufficiencyScore: report.dimensions.contextSufficiency.score,
      domainComplexityScore: report.dimensions.domainComplexity.score,
      requiredApprovals: [...report.requiredApprovals],
      missingContext: [...report.missingContext],
      risks: [...report.risks],
      riskEvidenceIds: [
        ...(report.requiredApprovals.length ? ['confidence.required_approvals'] : []),
      ],
      missingContextEvidenceIds: report.missingContext.map((_, index) => `confidence.missing_context.${index}`),
    });
  }

  riskScore(): number {
    return this.value.riskScore;
  }

  verifiabilityScore(): number {
    return this.value.verifiabilityScore;
  }

  contextSufficiencyScore(): number {
    return this.value.contextSufficiencyScore;
  }

  domainComplexityScore(): number {
    return this.value.domainComplexityScore;
  }

  requiredApprovals(): readonly string[] {
    return [...this.value.requiredApprovals];
  }

  requiredApprovalCount(): number {
    return this.value.requiredApprovals.length;
  }

  hasRequiredApprovals(): boolean {
    return this.requiredApprovalCount() > 0;
  }

  missingContext(): readonly string[] {
    return [...this.value.missingContext];
  }

  risks(): readonly string[] {
    return [...this.value.risks];
  }

  missingContextEvidenceIds(): readonly string[] {
    return [...this.value.missingContextEvidenceIds];
  }

  riskEvidenceIds(input?: {
    readonly includeLowRiskScore?: boolean;
  }): readonly string[] {
    return [
      ...(input?.includeLowRiskScore ? ['confidence.risk.low'] : []),
      ...this.value.riskEvidenceIds,
    ];
  }

  snapshot(): ExecutionConfidenceEvidenceSnapshot {
    return {
      riskScore: this.value.riskScore,
      verifiabilityScore: this.value.verifiabilityScore,
      contextSufficiencyScore: this.value.contextSufficiencyScore,
      domainComplexityScore: this.value.domainComplexityScore,
      requiredApprovals: this.requiredApprovals(),
      missingContext: this.missingContext(),
      risks: this.risks(),
      riskEvidenceIds: [...this.value.riskEvidenceIds],
      missingContextEvidenceIds: this.missingContextEvidenceIds(),
    };
  }
}

export class ExecutionConfidenceOutcome {
  private constructor(private readonly reportValue: ExecutionConfidenceReport) {}

  static from(report: ExecutionConfidenceReport): ExecutionConfidenceOutcome {
    return new ExecutionConfidenceOutcome(cloneReport(report));
  }

  decision(): ExecutionConfidenceDecision {
    return this.reportValue.decision;
  }

  score(): number {
    return this.reportValue.score;
  }

  threshold(): number {
    return this.reportValue.threshold;
  }

  belowThreshold(): boolean {
    return this.score() < this.threshold();
  }

  requiresApproval(): boolean {
    return this.reportValue.decision === 'request_approval' ||
      this.reportValue.requiredApprovals.length > 0;
  }

  requestsContext(): boolean {
    return this.reportValue.decision === 'request_context' ||
      this.reportValue.missingContext.length > 0;
  }

  hasRisks(): boolean {
    return this.reportValue.risks.length > 0;
  }

  shouldSpawnAgents(): boolean {
    return this.reportValue.decision === 'spawn_agents';
  }

  stopsExecution(): boolean {
    return this.reportValue.decision === 'stop';
  }

  report(): ExecutionConfidenceReport {
    return cloneReport(this.reportValue);
  }

  evidence(): ExecutionConfidenceEvidence {
    return ExecutionConfidenceEvidence.from(this.reportValue);
  }

  gateMaterial(): ExecutionConfidenceGateMaterial {
    return ExecutionConfidenceGateMaterial.from(this.reportValue);
  }
}

export const DEFAULT_CONFIDENCE_THRESHOLDS: Readonly<Record<ExecutionTaskClass, number>> = {
  simple_answer:      0.55,
  document_draft:     0.60,
  ui_design:          0.65,
  code_change:        0.75,
  storage_schema:     0.80,
  security_sensitive: 0.85,
};

export const DEFAULT_SPAWN_BUDGETS: Readonly<Record<ExecutionTaskClass, number>> = {
  simple_answer:      1,
  document_draft:     2,
  ui_design:          2,
  code_change:        3,
  storage_schema:     4,
  security_sensitive: 5,
};
