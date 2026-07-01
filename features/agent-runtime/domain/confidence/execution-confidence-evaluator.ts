import type {
  ConfidenceDimensionId,
  ConfidenceDimensionScore,
} from './confidence-dimension.js';
import {
  CONFIDENCE_DIMENSION_WEIGHTS,
} from './confidence-dimension.js';
import type {
  ExecutionConfidenceDecision,
  ExecutionConfidenceReport,
  ExecutionTaskProfile,
  ExecutionTaskClass,
} from './execution-confidence.js';
import {
  DEFAULT_CONFIDENCE_THRESHOLDS,
  DEFAULT_SPAWN_BUDGETS,
  ExecutionConfidenceOutcome,
} from './execution-confidence.js';
import type {
  RuntimeTaskProfile,
} from './runtime-task-profile.js';
import {
  RuntimeApprovalDemand,
  RuntimeTaskProfileModel,
  RuntimeToolPolicyRisk,
  RuntimeVerificationSignalCoverage,
} from './runtime-task-profile.js';
import {
  RuntimeContextInspectionPosture,
} from '../context-package/index.js';

export interface ConfidenceEvaluationAgentCandidate {
  readonly id: string;
  readonly role?: string;
  readonly scope?: readonly string[];
}

export interface ConfidenceAgentCandidateRosterSnapshot {
  readonly candidateIds: readonly string[];
  readonly reviewCandidateIds: readonly string[];
  readonly count: number;
}

export class ConfidenceAgentCandidateRoster {
  private constructor(private readonly candidateSet: ConfidenceAgentCandidateSet) {}

  static from(candidates?: readonly ConfidenceEvaluationAgentCandidate[]): ConfidenceAgentCandidateRoster {
    return new ConfidenceAgentCandidateRoster(ConfidenceAgentCandidateSet.from(candidates));
  }

  count(): number {
    return this.candidateSet.count();
  }

  hasMultipleCandidates(): boolean {
    return this.count() > 1;
  }

  hasBroadCandidateSet(): boolean {
    return this.count() > 2;
  }

  candidateIds(): readonly string[] {
    return this.candidateSet.candidateIds();
  }

  spawnCandidateIds(limit: number): readonly string[] {
    return this.candidateSet.spawnCandidateIds(limit);
  }

  reviewCandidateIds(): readonly string[] {
    return this.candidateSet.reviewCandidateIds();
  }

  snapshot(): ConfidenceAgentCandidateRosterSnapshot {
    return {
      candidateIds: this.candidateIds(),
      reviewCandidateIds: this.reviewCandidateIds(),
      count: this.count(),
    };
  }

}

class ConfidenceAgentCandidateSet {
  private constructor(private readonly candidatesValue: readonly ConfidenceEvaluationAgentCandidate[]) {}

  static from(candidates?: readonly ConfidenceEvaluationAgentCandidate[]): ConfidenceAgentCandidateSet {
    return new ConfidenceAgentCandidateSet((candidates ?? []).map(candidate => ({
      id: candidate.id,
      role: candidate.role,
      scope: candidate.scope ? [...candidate.scope] : undefined,
    })));
  }

  count(): number {
    return this.candidatesValue.length;
  }

  candidateIds(): readonly string[] {
    return this.candidatesValue.map(candidate => candidate.id);
  }

  spawnCandidateIds(limit: number): readonly string[] {
    return this.candidateIds().slice(0, limit);
  }

  reviewCandidateIds(): readonly string[] {
    return this.reviewCandidates().map(candidate => candidate.id);
  }

  private reviewCandidates(): readonly ConfidenceEvaluationAgentCandidate[] {
    return this.candidatesValue.filter(candidate => this.isReviewCandidate(candidate));
  }

  private isReviewCandidate(candidate: ConfidenceEvaluationAgentCandidate): boolean {
    return candidate.role === 'review' || candidate.scope?.includes('review') === true;
  }
}

export interface ConfidenceEvaluationRuntimeManifest {
  readonly provider?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly loadedContextCount?: number;
}

export interface ConfidenceEvaluationFinding {
  readonly message: string;
}

export interface ConfidenceEvaluationContextInspectionReport {
  readonly status: 'sufficient' | 'warning' | 'insufficient';
  readonly traceSummary: string;
  readonly missingContext: readonly ConfidenceEvaluationFinding[];
  readonly riskyContext: readonly ConfidenceEvaluationFinding[];
  readonly misplacedContext: readonly ConfidenceEvaluationFinding[];
}

export interface ConfidenceEvaluationContextSufficiencyVerdict {
  readonly status: 'sufficient' | 'warning' | 'insufficient';
  readonly missingContextCandidates?: readonly string[];
}

export interface ConfidenceContextFindingMessagesSnapshot {
  readonly missingContext: readonly string[];
  readonly risks: readonly string[];
}

export class ConfidenceContextFindingMessages {
  private constructor(private readonly findings: ConfidenceContextFindingCollection) {}

  static from(input: {
    readonly inspection?: ConfidenceEvaluationContextInspectionReport;
    readonly verdict?: ConfidenceEvaluationContextSufficiencyVerdict;
  }): ConfidenceContextFindingMessages {
    return new ConfidenceContextFindingMessages(ConfidenceContextFindingCollection.from(input));
  }

  missingContext(): readonly string[] {
    return this.findings.missingContext();
  }

  risks(): readonly string[] {
    return this.findings.risks();
  }

  snapshot(): ConfidenceContextFindingMessagesSnapshot {
    return this.findings.snapshot();
  }
}

class ConfidenceContextFindingCollection {
  private constructor(private readonly value: ConfidenceContextFindingMessagesSnapshot) {}

  static from(input: {
    readonly inspection?: ConfidenceEvaluationContextInspectionReport;
    readonly verdict?: ConfidenceEvaluationContextSufficiencyVerdict;
  }): ConfidenceContextFindingCollection {
    return new ConfidenceContextFindingCollection({
      missingContext: [
        ...this.missingInspectionMessages(input.inspection),
        ...(input.verdict?.missingContextCandidates ?? []),
      ],
      risks: [
        ...this.riskyInspectionMessages(input.inspection),
        ...this.misplacedInspectionMessages(input.inspection),
      ],
    });
  }

  missingContext(): readonly string[] {
    return [...this.value.missingContext];
  }

  risks(): readonly string[] {
    return [...this.value.risks];
  }

  snapshot(): ConfidenceContextFindingMessagesSnapshot {
    return {
      missingContext: this.missingContext(),
      risks: this.risks(),
    };
  }

  private static missingInspectionMessages(
    inspection?: ConfidenceEvaluationContextInspectionReport,
  ): readonly string[] {
    return inspection?.missingContext.map(finding => finding.message) ?? [];
  }

  private static riskyInspectionMessages(
    inspection?: ConfidenceEvaluationContextInspectionReport,
  ): readonly string[] {
    return inspection?.riskyContext.map(finding => finding.message) ?? [];
  }

  private static misplacedInspectionMessages(
    inspection?: ConfidenceEvaluationContextInspectionReport,
  ): readonly string[] {
    return inspection?.misplacedContext.map(finding => finding.message) ?? [];
  }
}

export interface ConfidenceApprovalSetSnapshot {
  readonly approvals: readonly string[];
  readonly count: number;
  readonly hasApprovals: boolean;
}

export class ConfidenceApprovalSet {
  private constructor(private readonly approvalsValue: ConfidenceApprovalCollection) {}

  static from(approvals: readonly string[]): ConfidenceApprovalSet {
    return new ConfidenceApprovalSet(ConfidenceApprovalCollection.from(approvals));
  }

  approvals(): readonly string[] {
    return this.approvalsValue.approvals();
  }

  hasApprovals(): boolean {
    return this.approvalsValue.hasApprovals();
  }

  count(): number {
    return this.approvalsValue.count();
  }

  snapshot(): ConfidenceApprovalSetSnapshot {
    return this.approvalsValue.snapshot();
  }
}

class ConfidenceApprovalCollection {
  private constructor(private readonly approvalValues: readonly string[]) {}

  static from(approvals: readonly string[]): ConfidenceApprovalCollection {
    return new ConfidenceApprovalCollection([...new Set(approvals.filter(Boolean))]);
  }

  approvals(): readonly string[] {
    return [...this.approvalValues];
  }

  hasApprovals(): boolean {
    return this.approvalValues.length > 0;
  }

  count(): number {
    return this.approvalValues.length;
  }

  snapshot(): ConfidenceApprovalSetSnapshot {
    return {
      approvals: this.approvals(),
      count: this.count(),
      hasApprovals: this.hasApprovals(),
    };
  }
}

export interface ConfidenceExecutionLimitsSnapshot {
  readonly threshold: number;
  readonly spawnBudget: number;
  readonly taskClass: ExecutionTaskClass;
}

export class ConfidenceExecutionLimits {
  private constructor(private readonly value: ConfidenceExecutionLimitsSnapshot) {}

  static from(input: {
    readonly task?: ExecutionTaskProfile;
    readonly taskClass: ExecutionTaskClass;
  }): ConfidenceExecutionLimits {
    return new ConfidenceExecutionLimits({
      threshold: input.task?.threshold ?? DEFAULT_CONFIDENCE_THRESHOLDS[input.taskClass],
      spawnBudget: input.task?.spawnBudgetHint ?? DEFAULT_SPAWN_BUDGETS[input.taskClass],
      taskClass: input.taskClass,
    });
  }

  threshold(): number {
    return this.value.threshold;
  }

  spawnBudget(): number {
    return this.value.spawnBudget;
  }

  snapshot(): ConfidenceExecutionLimitsSnapshot {
    return { ...this.value };
  }
}

export interface ConfidenceEvaluationToolPolicy {
  readonly workspaceEdit?: string;
  readonly shellCommand?: string;
  readonly providerNativeTools?: string;
}

export interface ConfidenceVerificationSignals {
  readonly hasTests?: boolean;
  readonly hasDiff?: boolean;
  readonly hasOutputContract?: boolean;
  readonly hasReviewCriteria?: boolean;
}

export interface EvaluateExecutionConfidenceInput {
  readonly requestRef: string;
  readonly userInstruction: string;
  readonly task?: ExecutionTaskProfile;
  readonly workAreaIds?: readonly string[];
  readonly agentCandidates?: readonly ConfidenceEvaluationAgentCandidate[];
  readonly runtimeManifest?: ConfidenceEvaluationRuntimeManifest;
  readonly contextInspectionReport?: ConfidenceEvaluationContextInspectionReport;
  readonly contextSufficiencyVerdict?: ConfidenceEvaluationContextSufficiencyVerdict;
  readonly toolPolicy?: ConfidenceEvaluationToolPolicy;
  readonly runtimeTaskProfile?: RuntimeTaskProfile;
  readonly sessionRecallSummary?: string;
  readonly verificationSignals?: ConfidenceVerificationSignals;
}

export type ConfidenceDimensionScores = Readonly<Record<ConfidenceDimensionId, ConfidenceDimensionScore>>;

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function dimension(
  id: ConfidenceDimensionId,
  score: number,
  reasons: readonly string[],
): ConfidenceDimensionScore {
  return {
    id,
    score: round(clamp(score)),
    weight: CONFIDENCE_DIMENSION_WEIGHTS[id],
    reasons,
  };
}

export interface ExecutionTaskClassifier {
  classify(input: EvaluateExecutionConfidenceInput): ExecutionTaskClass;
}

class ConfidenceWorkAreaSet {
  private static readonly codeChangeAreas = new Set(['front', 'back', 'data', 'devops']);

  private constructor(private readonly areaIds: readonly string[]) {}

  static from(areaIds?: readonly string[]): ConfidenceWorkAreaSet {
    return new ConfidenceWorkAreaSet([...(areaIds ?? [])]);
  }

  count(): number {
    return this.areaIds.length;
  }

  hasMultipleAreas(): boolean {
    return this.count() >= 3;
  }

  labels(): readonly string[] {
    return [...this.areaIds];
  }

  indicatesCodeChange(): boolean {
    return this.areaIds.some(areaId => ConfidenceWorkAreaSet.codeChangeAreas.has(areaId));
  }

  indicatesUiDesign(): boolean {
    return this.includes('design');
  }

  indicatesDocumentDraft(): boolean {
    return this.includes('doc');
  }

  private includes(areaId: string): boolean {
    return this.areaIds.includes(areaId);
  }
}

export class DefaultExecutionTaskClassifier implements ExecutionTaskClassifier {
  classify(input: EvaluateExecutionConfidenceInput): ExecutionTaskClass {
    const profile = input.runtimeTaskProfile
      ? RuntimeTaskProfileModel.from(input.runtimeTaskProfile)
      : undefined;
    if (input.task?.taskClass) return input.task.taskClass;
    if (profile?.outputKind() === 'workspace_edit_plan') return 'code_change';
    const toolExposure = profile?.toolExposure();
    if (toolExposure?.allowsWorkspaceWrite() || toolExposure?.allowsShell()) {
      return 'security_sensitive';
    }
    const workAreas = ConfidenceWorkAreaSet.from(input.workAreaIds);
    if (workAreas.indicatesCodeChange()) {
      return 'code_change';
    }
    if (workAreas.indicatesUiDesign()) return 'ui_design';
    if (workAreas.indicatesDocumentDraft()) return 'document_draft';
    return 'simple_answer';
  }
}

export interface TaskConfidencePostureSnapshot {
  readonly taskClass: ExecutionTaskClass;
  readonly simpleAnswer: boolean;
  readonly securitySensitive: boolean;
  readonly specialistReviewRequired: boolean;
}

export class TaskConfidencePosture {
  private constructor(private readonly value: TaskConfidencePostureSnapshot) {}

  static fromTaskClass(taskClass: ExecutionTaskClass): TaskConfidencePosture {
    return new TaskConfidencePosture({
      taskClass,
      simpleAnswer: taskClass === 'simple_answer',
      securitySensitive: taskClass === 'security_sensitive',
      specialistReviewRequired: taskClass === 'storage_schema' || taskClass === 'security_sensitive',
    });
  }

  taskClass(): ExecutionTaskClass {
    return this.value.taskClass;
  }

  isSimpleAnswer(): boolean {
    return this.value.simpleAnswer;
  }

  isSecuritySensitive(): boolean {
    return this.value.securitySensitive;
  }

  requiresSpecialistReview(): boolean {
    return this.value.specialistReviewRequired;
  }

  snapshot(): TaskConfidencePostureSnapshot {
    return { ...this.value };
  }
}

export class ConfidenceEvaluationContext {
  private readonly runtimeTaskProfileModel?: RuntimeTaskProfileModel;

  constructor(
    readonly input: EvaluateExecutionConfidenceInput,
    readonly taskClass: ExecutionTaskClass,
  ) {
    this.runtimeTaskProfileModel = input.runtimeTaskProfile
      ? RuntimeTaskProfileModel.from(input.runtimeTaskProfile)
      : undefined;
  }

  taskPosture(): TaskConfidencePosture {
    return TaskConfidencePosture.fromTaskClass(this.taskClass);
  }

  isSimpleAnswer(): boolean {
    return this.taskPosture().isSimpleAnswer();
  }

  isSecuritySensitive(): boolean {
    return this.taskPosture().isSecuritySensitive();
  }

  requiresSpecialistReview(): boolean {
    return this.taskPosture().requiresSpecialistReview();
  }

  agentCandidateRoster(): ConfidenceAgentCandidateRoster {
    return ConfidenceAgentCandidateRoster.from(this.input.agentCandidates);
  }

  executionLimits(): ConfidenceExecutionLimits {
    return ConfidenceExecutionLimits.from({
      task: this.input.task,
      taskClass: this.taskClass,
    });
  }

  hasRuntimeTaskProfile(): boolean {
    return this.runtimeTaskProfileModel !== undefined;
  }

  capabilityDemand() {
    return this.runtimeTaskProfileModel?.capabilityDemand();
  }

  toolExposure() {
    return this.runtimeTaskProfileModel?.toolExposure();
  }

  toolPolicyRisk(): RuntimeToolPolicyRisk | undefined {
    if (!this.input.toolPolicy) return undefined;

    return RuntimeToolPolicyRisk.from({
      toolPolicy: this.input.toolPolicy,
      approvalDemand: RuntimeApprovalDemand.from({}),
    });
  }

  contextWorkflowEvidence() {
    return this.runtimeTaskProfileModel?.contextNeed().workflowEvidence();
  }

  contextInspectionPosture(): RuntimeContextInspectionPosture | undefined {
    return this.input.contextInspectionReport
      ? RuntimeContextInspectionPosture.fromStatus(this.input.contextInspectionReport.status)
      : undefined;
  }

  hasRiskyOrMisplacedContext(): boolean {
    return this.runtimeTaskProfileModel?.contextNeed().hasRiskyOrMisplacedContext() ?? false;
  }

  findingMessages(): ConfidenceContextFindingMessages {
    return ConfidenceContextFindingMessages.from({
      inspection: this.input.contextInspectionReport,
      verdict: this.input.contextSufficiencyVerdict,
    });
  }

  verificationEvidenceCoverage() {
    return this.runtimeTaskProfileModel?.verificationNeed().evidenceCoverage();
  }

  verificationSignalCoverage(): RuntimeVerificationSignalCoverage | undefined {
    if (!this.input.verificationSignals) return undefined;

    return RuntimeVerificationSignalCoverage.from({
      signals: this.input.verificationSignals,
      outputHasContract: false,
      requiresVerification: false,
    });
  }

  hasKnowledgeRiskSignals(): boolean {
    return this.runtimeTaskProfileModel?.knowledgeSignals().hasRiskSignals() ?? false;
  }
}

export interface ConfidenceDimensionEvaluator {
  readonly id: ConfidenceDimensionId;
  evaluate(context: ConfidenceEvaluationContext): ConfidenceDimensionScore;
}

export class AmbiguityConfidenceEvaluator implements ConfidenceDimensionEvaluator {
  readonly id = 'ambiguity' as const;

  evaluate(context: ConfidenceEvaluationContext): ConfidenceDimensionScore {
    const { input } = context;
    const reasons: string[] = [];
    const text = input.userInstruction.trim();
    let score = 0.92;
    if (text.length < 8) {
      score -= 0.25;
      reasons.push('요청 문장이 짧아 의도를 확정하기 어렵습니다.');
    }
    const capabilityDemand = context.capabilityDemand();
    const posture = context.taskPosture();
    if (capabilityDemand?.isEmpty() && !posture.isSimpleAnswer()) {
      score -= 0.12;
      reasons.push('작업에 필요한 capability evidence가 아직 수렴되지 않았습니다.');
    }
    if (input.task?.labels?.length) {
      score += 0.05;
      reasons.push('작업 label이 함께 제공되었습니다.');
    }
    return dimension(this.id, score, reasons);
  }
}

export class DomainComplexityConfidenceEvaluator implements ConfidenceDimensionEvaluator {
  readonly id = 'domainComplexity' as const;

  evaluate(context: ConfidenceEvaluationContext): ConfidenceDimensionScore {
    const { input } = context;
    const reasons: string[] = [];
    const workAreas = ConfidenceWorkAreaSet.from(input.workAreaIds);
    let score = 0.9;
    if (workAreas.hasMultipleAreas()) {
      score -= 0.2;
      reasons.push(`여러 작업 범주가 섞여 있습니다: ${workAreas.labels().join(', ')}`);
    }
    if (context.agentCandidateRoster().hasBroadCandidateSet()) {
      score -= 0.1;
      reasons.push('후보 agent가 많아 역할 분리가 필요할 수 있습니다.');
    }
    const capabilityDemand = context.capabilityDemand();
    const requiredCapabilities = capabilityDemand?.count() ?? 0;
    if (capabilityDemand?.isComplex()) {
      score -= 0.14;
      reasons.push(`필수 capability ${requiredCapabilities}개가 필요합니다.`);
    }
    if (context.taskPosture().requiresSpecialistReview()) {
      score -= 0.15;
      reasons.push('저장소/보안 계열 작업은 전문 검토가 필요합니다.');
    }
    return dimension(this.id, score, reasons);
  }
}

export class RiskConfidenceEvaluator implements ConfidenceDimensionEvaluator {
  readonly id = 'risk' as const;

  evaluate(context: ConfidenceEvaluationContext): ConfidenceDimensionScore {
    const reasons: string[] = [];
    let score = 0.9;
    const toolPolicyRisk = context.toolPolicyRisk();
    if (toolPolicyRisk?.allowsWorkspaceWrite()) {
      score -= 0.12;
      reasons.push('워크스페이스 직접 수정 권한이 활성화되어 있습니다.');
    }
    if (toolPolicyRisk?.allowsShell()) {
      score -= 0.12;
      reasons.push('Shell 실행 권한이 넓게 열려 있습니다.');
    }
    if (context.taskPosture().isSecuritySensitive()) {
      score -= 0.2;
      reasons.push('보안/권한 작업은 승인 게이트가 필요합니다.');
    }
    const toolExposure = context.toolExposure();
    if (toolExposure?.requiresWorkspaceProposal()) {
      score -= 0.08;
      reasons.push('워크스페이스 변경이 proposal/approval 경로를 요구합니다.');
    }
    if (toolExposure?.hasApprovalRequiredCapabilities()) {
      score -= 0.12;
      reasons.push(`approval이 필요한 capability가 있습니다: ${toolExposure.approvalRequiredCapabilities().join(', ')}`);
    }
    if (context.hasRiskyOrMisplacedContext()) {
      score -= 0.1;
      reasons.push('context inspection에서 risky/misplaced context가 발견되었습니다.');
    }
    if (context.hasKnowledgeRiskSignals()) {
      score -= 0.1;
      reasons.push('workflow knowledge evidence가 risk signal을 제공합니다.');
    }
    return dimension(this.id, score, reasons);
  }
}

export class ContextSufficiencyConfidenceEvaluator implements ConfidenceDimensionEvaluator {
  readonly id = 'contextSufficiency' as const;

  evaluate(context: ConfidenceEvaluationContext): ConfidenceDimensionScore {
    const { input } = context;
    const reasons: string[] = [];
    let score = 0.88;
    const inspectionReport = input.contextInspectionReport;
    const inspectionPosture = context.contextInspectionPosture();
    if (inspectionReport && inspectionPosture) {
      if (inspectionPosture.warnsContextReadiness()) {
        score -= 0.18;
        reasons.push(inspectionReport.traceSummary);
      }
      if (inspectionPosture.requiresContextRecovery()) {
        score -= 0.38;
        reasons.push(inspectionReport.traceSummary);
      }
    }
    if (input.contextSufficiencyVerdict?.status === 'insufficient') {
      score -= 0.22;
      reasons.push('LLM context reviewer가 컨텍스트 부족을 보고했습니다.');
    }
    if (!input.runtimeManifest?.loadedContextCount && !context.taskPosture().isSimpleAnswer()) {
      score -= 0.14;
      reasons.push('작업 컨텍스트 항목 수가 확인되지 않습니다.');
    }
    if (input.sessionRecallSummary) {
      score += 0.04;
      reasons.push('세션 recall 요약이 제공되었습니다.');
    }
    const contextWorkflowEvidence = context.contextWorkflowEvidence();
    if (contextWorkflowEvidence?.hasMissingContext()) {
      score -= 0.16;
      reasons.push(`runtime task profile에 missing context ${contextWorkflowEvidence.missingContextCount()}개가 있습니다.`);
    }
    if (contextWorkflowEvidence?.requiresHandoffReload()) {
      score -= 0.12;
      reasons.push('handoff reload 또는 approval이 필요한 context 상태입니다.');
    }
    return dimension(this.id, score, reasons);
  }
}

export class ExecutionReadinessConfidenceEvaluator implements ConfidenceDimensionEvaluator {
  readonly id = 'executionReadiness' as const;

  evaluate(context: ConfidenceEvaluationContext): ConfidenceDimensionScore {
    const { input } = context;
    const reasons: string[] = [];
    let score = 0.86;
    if (!input.runtimeManifest?.model) {
      score -= 0.18;
      reasons.push('실행 모델 정보가 없습니다.');
    }
    if (!input.runtimeManifest?.workspacePath && !context.taskPosture().isSimpleAnswer()) {
      score -= 0.18;
      reasons.push('워크스페이스 경로가 없습니다.');
    }
    if (context.toolPolicyRisk()?.allowsProviderNativeTools()) {
      score -= 0.08;
      reasons.push('Provider native tools가 활성화되어 Collab Tool Runtime과 충돌할 수 있습니다.');
    }
    const toolExposure = context.toolExposure();
    if (toolExposure?.allowsProviderNativeTools()) {
      score -= 0.06;
      reasons.push('runtime task profile에서 provider native tool surface가 열려 있습니다.');
    }
    return dimension(this.id, score, reasons);
  }
}

export class VerifiabilityConfidenceEvaluator implements ConfidenceDimensionEvaluator {
  readonly id = 'verifiability' as const;

  evaluate(context: ConfidenceEvaluationContext): ConfidenceDimensionScore {
    const reasons: string[] = [];
    const signalCoverage = context.verificationSignalCoverage();
    const profileVerificationCoverage = context.verificationEvidenceCoverage();
    let score = 0.62;
    if (signalCoverage?.evidence().hasTests || profileVerificationCoverage?.hasTests()) {
      score += 0.16;
      reasons.push('테스트 실행 신호가 있습니다.');
    }
    if (signalCoverage?.evidence().hasDiff || profileVerificationCoverage?.hasDiff()) {
      score += 0.1;
      reasons.push('변경 diff를 검증할 수 있습니다.');
    }
    if (signalCoverage?.hasOutputContract() || profileVerificationCoverage?.hasOutputContract()) {
      score += 0.08;
      reasons.push('출력 계약이 있습니다.');
    }
    if (signalCoverage?.evidence().hasReviewCriteria || profileVerificationCoverage?.hasReviewCriteria()) {
      score += 0.08;
      reasons.push('리뷰 기준이 있습니다.');
    }
    if (profileVerificationCoverage?.lacksRequiredEvidence()) {
      score -= 0.14;
      reasons.push('검증이 필요한 출력이지만 테스트 또는 리뷰 기준이 부족합니다.');
    }
    if (!signalCoverage && !context.hasRuntimeTaskProfile() && !context.taskPosture().isSimpleAnswer()) {
      score -= 0.12;
      reasons.push('검증 신호가 제공되지 않았습니다.');
    }
    return dimension(this.id, score, reasons);
  }
}

export function createDefaultConfidenceDimensionEvaluators(): readonly ConfidenceDimensionEvaluator[] {
  return [
    new AmbiguityConfidenceEvaluator(),
    new DomainComplexityConfidenceEvaluator(),
    new RiskConfidenceEvaluator(),
    new ContextSufficiencyConfidenceEvaluator(),
    new ExecutionReadinessConfidenceEvaluator(),
    new VerifiabilityConfidenceEvaluator(),
  ];
}

export class ConfidenceDimensionEvaluationSet {
  private readonly evaluatorCollection: ConfidenceDimensionEvaluatorCollection;

  constructor(evaluators: readonly ConfidenceDimensionEvaluator[] = createDefaultConfidenceDimensionEvaluators()) {
    this.evaluatorCollection = ConfidenceDimensionEvaluatorCollection.from(evaluators);
  }

  evaluate(context: ConfidenceEvaluationContext): ConfidenceDimensionScores {
    const evaluated = this.evaluatorCollection.evaluate(context);
    return {
      ambiguity: evaluated.get('ambiguity') ?? dimension('ambiguity', 1, []),
      domainComplexity: evaluated.get('domainComplexity') ?? dimension('domainComplexity', 1, []),
      risk: evaluated.get('risk') ?? dimension('risk', 1, []),
      contextSufficiency: evaluated.get('contextSufficiency') ?? dimension('contextSufficiency', 1, []),
      executionReadiness: evaluated.get('executionReadiness') ?? dimension('executionReadiness', 1, []),
      verifiability: evaluated.get('verifiability') ?? dimension('verifiability', 1, []),
    };
  }
}

class ConfidenceDimensionEvaluatorCollection {
  private constructor(private readonly evaluators: readonly ConfidenceDimensionEvaluator[]) {}

  static from(evaluators: readonly ConfidenceDimensionEvaluator[]): ConfidenceDimensionEvaluatorCollection {
    return new ConfidenceDimensionEvaluatorCollection([...evaluators]);
  }

  evaluate(context: ConfidenceEvaluationContext): ReadonlyMap<ConfidenceDimensionId, ConfidenceDimensionScore> {
    const evaluated = new Map<ConfidenceDimensionId, ConfidenceDimensionScore>();
    for (const evaluator of this.evaluators) {
      evaluated.set(evaluator.id, evaluator.evaluate(context));
    }
    return evaluated;
  }
}

export class WeightedConfidenceScorer {
  score(dimensions: ConfidenceDimensionScores): number {
    return round(
      Object.values(dimensions).reduce((sum, entry) => sum + entry.score * entry.weight, 0),
    );
  }
}

export class ConfidenceApprovalPolicy {
  requiredApprovals(context: ConfidenceEvaluationContext, dimensions: ConfidenceDimensionScores): readonly string[] {
    const approvals: string[] = [];
    if (dimensions.risk.score < 0.55) approvals.push('risk_gate');
    const toolPolicyRisk = context.toolPolicyRisk();
    if (toolPolicyRisk?.allowsWorkspaceWrite()) approvals.push('workspace_edit');
    if (toolPolicyRisk?.allowsShell()) approvals.push('shell_command');
    if (context.taskPosture().isSecuritySensitive()) approvals.push('security_sensitive');
    const toolExposure = context.toolExposure();
    approvals.push(...(toolExposure?.approvalRequiredCapabilities() ?? []));
    return ConfidenceApprovalSet.from(approvals).approvals();
  }
}

export class ConfidenceDecisionPolicy {
  decide(input: {
    readonly context: ConfidenceEvaluationContext;
    readonly score: number;
    readonly threshold: number;
    readonly approvals: readonly string[];
  }): ExecutionConfidenceDecision {
    if (input.context.contextInspectionPosture()?.requiresContextRecovery()) {
      return 'request_context';
    }
    if (ConfidenceApprovalSet.from(input.approvals).hasApprovals() && input.score < 0.85) return 'request_approval';
    if (input.score >= Math.max(0.85, input.threshold)) return 'single_agent';
    if (input.score >= input.threshold) return 'execute_with_review';
    if (input.context.agentCandidateRoster().hasMultipleCandidates()) return 'spawn_agents';
    return 'request_context';
  }
}

export interface ConfidenceRecommendedAgentSelection {
  recommend(context: ConfidenceEvaluationContext, decision: ExecutionConfidenceDecision): readonly string[];
}

export class ConfidenceRecommendedAgentPolicy implements ConfidenceRecommendedAgentSelection {
  recommend(context: ConfidenceEvaluationContext, decision: ExecutionConfidenceDecision): readonly string[] {
    if (decision === 'single_agent') return [];
    const roster = context.agentCandidateRoster();
    if (decision === 'spawn_agents') return roster.spawnCandidateIds(3);
    if (decision === 'execute_with_review') return roster.reviewCandidateIds();
    return [];
  }
}

export class ExecutionConfidenceReportBuilder {
  constructor(private readonly recommendedAgentSelection: ConfidenceRecommendedAgentSelection) {}

  build(input: {
    readonly context: ConfidenceEvaluationContext;
    readonly dimensions: ConfidenceDimensionScores;
    readonly score: number;
    readonly threshold: number;
    readonly decision: ExecutionConfidenceDecision;
    readonly approvals: readonly string[];
  }): ExecutionConfidenceReport {
    const { context } = input;
    const executionLimits = context.executionLimits();
    const findingMessages = context.findingMessages();
    return {
      score: input.score,
      threshold: input.threshold,
      decision: input.decision,
      dimensions: input.dimensions,
      spawnBudget: executionLimits.spawnBudget(),
      recommendedAgents: this.recommendedAgentSelection.recommend(context, input.decision),
      requiredApprovals: input.approvals,
      missingContext: findingMessages.missingContext(),
      risks: findingMessages.risks(),
      traceSummary: `Confidence ${input.score.toFixed(2)} / threshold ${input.threshold.toFixed(2)} → ${input.decision}`,
    };
  }
}

export interface ExecutionConfidenceEvaluatorInput {
  readonly taskClassifier?: ExecutionTaskClassifier;
  readonly dimensionSet?: ConfidenceDimensionEvaluationSet;
  readonly scorer?: WeightedConfidenceScorer;
  readonly approvalPolicy?: ConfidenceApprovalPolicy;
  readonly decisionPolicy?: ConfidenceDecisionPolicy;
  readonly recommendedAgentSelection?: ConfidenceRecommendedAgentSelection;
  readonly reportBuilder?: ExecutionConfidenceReportBuilder;
}

export interface ExecutionConfidenceEvaluatorCollaborators {
  readonly taskClassifier: ExecutionTaskClassifier;
  readonly dimensionSet: ConfidenceDimensionEvaluationSet;
  readonly scorer: WeightedConfidenceScorer;
  readonly approvalPolicy: ConfidenceApprovalPolicy;
  readonly decisionPolicy: ConfidenceDecisionPolicy;
  readonly reportBuilder: ExecutionConfidenceReportBuilder;
}

export function defaultExecutionConfidenceEvaluatorCollaborators(
  input: ExecutionConfidenceEvaluatorInput = {},
): ExecutionConfidenceEvaluatorCollaborators {
  const recommendedAgentSelection = input.recommendedAgentSelection ?? new ConfidenceRecommendedAgentPolicy();
  return {
    taskClassifier: input.taskClassifier ?? new DefaultExecutionTaskClassifier(),
    dimensionSet: input.dimensionSet ?? new ConfidenceDimensionEvaluationSet(),
    scorer: input.scorer ?? new WeightedConfidenceScorer(),
    approvalPolicy: input.approvalPolicy ?? new ConfidenceApprovalPolicy(),
    decisionPolicy: input.decisionPolicy ?? new ConfidenceDecisionPolicy(),
    reportBuilder: input.reportBuilder ?? new ExecutionConfidenceReportBuilder(recommendedAgentSelection),
  };
}

export class ExecutionConfidenceEvaluator {
  constructor(
    private readonly taskClassifier: ExecutionTaskClassifier,
    private readonly dimensionSet: ConfidenceDimensionEvaluationSet,
    private readonly scorer: WeightedConfidenceScorer,
    private readonly approvalPolicy: ConfidenceApprovalPolicy,
    private readonly decisionPolicy: ConfidenceDecisionPolicy,
    private readonly reportBuilder: ExecutionConfidenceReportBuilder,
  ) {}

  static create(input: ExecutionConfidenceEvaluatorInput = {}): ExecutionConfidenceEvaluator {
    const collaborators = defaultExecutionConfidenceEvaluatorCollaborators(input);
    return new ExecutionConfidenceEvaluator(
      collaborators.taskClassifier,
      collaborators.dimensionSet,
      collaborators.scorer,
      collaborators.approvalPolicy,
      collaborators.decisionPolicy,
      collaborators.reportBuilder,
    );
  }

  outcome(input: EvaluateExecutionConfidenceInput): ExecutionConfidenceOutcome {
    const context = new ConfidenceEvaluationContext(input, this.taskClassifier.classify(input));
    const threshold = context.executionLimits().threshold();
    const dimensions = this.dimensionSet.evaluate(context);
    const score = this.scorer.score(dimensions);
    const approvals = this.approvalPolicy.requiredApprovals(context, dimensions);
    const decision = this.decisionPolicy.decide({ context, score, threshold, approvals });
    return ExecutionConfidenceOutcome.from(this.reportBuilder.build({
      context,
      dimensions,
      score,
      threshold,
      decision,
      approvals,
    }));
  }

  evaluate(input: EvaluateExecutionConfidenceInput): ExecutionConfidenceReport {
    return this.outcome(input).report();
  }
}
