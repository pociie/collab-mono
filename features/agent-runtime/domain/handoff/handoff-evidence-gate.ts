import type {
  HandoffContextRefKind,
  HandoffReloadRequest,
  HandoffReloadRequestReason,
} from './handoff-continuation.js';
import type { HandoffPackageSnapshot } from './handoff-package.js';

export interface HandoffEvidenceTraceInput {
  readonly type: string;
  readonly status?: string;
  readonly summary: string;
  readonly detail?: unknown;
}

export interface HandoffEvidenceGateInput {
  readonly runId: string;
  readonly requestRefId?: string;
  readonly handoffPackage?: HandoffPackageSnapshot;
  readonly traces: readonly HandoffEvidenceTraceInput[];
  readonly now?: string;
}

export interface HandoffEvidenceGateReport {
  readonly status: 'passed' | 'warning' | 'failed';
  readonly reloadRequests: readonly HandoffReloadRequest[];
  readonly missingEvidence: readonly string[];
  readonly recommendedAction: 'continue' | 'reload_context' | 'open_handoff_review';
}

export type HandoffEvidenceGateOutcomeSnapshot = HandoffEvidenceGateReport;

export interface HandoffEvidenceReloadAssessmentSnapshot {
  readonly status: HandoffEvidenceGateReport['status'];
  readonly missingEvidence: readonly string[];
  readonly recommendedAction: HandoffEvidenceGateReport['recommendedAction'];
  readonly blockingRequestCount: number;
  readonly warningRequestCount: number;
}

export type HandoffReloadRequestDraft = {
  readonly ruleId: string;
  readonly reason: HandoffReloadRequestReason;
  readonly severity: HandoffReloadRequest['severity'];
  readonly summary: string;
  readonly missingEvidence: readonly string[];
  readonly requiredContextKinds: readonly HandoffContextRefKind[];
  readonly includeRefs?: readonly string[];
  readonly excludeRefs?: readonly string[];
  readonly requireOperatorReview?: boolean;
  readonly suggestedFields?: readonly string[];
};

export interface HandoffEvidenceRuleInput {
  readonly request: HandoffEvidenceGateInput;
  readonly traces: HandoffEvidenceTraceSet;
  readonly packageView: HandoffEvidencePackageView;
}

export interface HandoffEvidenceRule {
  readonly id: string;
  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[];
}

export class HandoffEvidenceTraceSet {
  private constructor(private readonly traces: readonly HandoffEvidenceTraceInput[]) {}

  static from(traces: readonly HandoffEvidenceTraceInput[]): HandoffEvidenceTraceSet {
    return new HandoffEvidenceTraceSet(traces.map(cloneEvidenceTrace));
  }

  has(type: string): boolean {
    return this.traces.some(trace => trace.type === type);
  }

  hasSuccessful(type: string): boolean {
    return this.traces.some(trace => trace.type === type && trace.status !== 'failed');
  }
}

export interface HandoffEvidenceCoverageSnapshot {
  readonly hasContinuationState: boolean;
  readonly producesWorkspaceEditPlan: boolean;
  readonly requiresReviewBeforeReload: boolean;
  readonly hasBlockedContinuationMatch: boolean;
  readonly reloadAnchorRef: string;
  readonly reviewMissingEvidence: readonly string[];
}

export class HandoffEvidenceCoverage {
  private constructor(
    private readonly value: HandoffEvidenceCoverageSnapshot,
  ) {}

  static fromPackage(snapshot: HandoffPackageSnapshot): HandoffEvidenceCoverage {
    return new HandoffEvidenceCoverage({
      hasContinuationState: Boolean(snapshot.continuationStateId),
      producesWorkspaceEditPlan: snapshot.task.route === 'workspace_edit_plan' ||
        snapshot.task.outputKind === 'workspace_edit_plan',
      requiresReviewBeforeReload: snapshot.status === 'needs_context' ||
        snapshot.status === 'blocked' ||
        snapshot.status === 'needs_approval',
      hasBlockedContinuationMatch: snapshot.summary.decisions
        .some(decision => /stateMatch=\d+%:blocked/.test(decision)),
      reloadAnchorRef: snapshot.continuationStateId ?? snapshot.id,
      reviewMissingEvidence: snapshot.summary.blockers.length
        ? [...snapshot.summary.blockers]
        : ['handoff_review coordination'],
    });
  }

  hasContinuationState(): boolean {
    return this.value.hasContinuationState;
  }

  producesWorkspaceEditPlan(): boolean {
    return this.value.producesWorkspaceEditPlan;
  }

  requiresReviewBeforeReload(): boolean {
    return this.value.requiresReviewBeforeReload;
  }

  hasBlockedContinuationMatch(): boolean {
    return this.value.hasBlockedContinuationMatch;
  }

  reloadAnchorRef(): string {
    return this.value.reloadAnchorRef;
  }

  reviewMissingEvidence(): readonly string[] {
    return [...this.value.reviewMissingEvidence];
  }

  snapshot(): HandoffEvidenceCoverageSnapshot {
    return {
      ...this.value,
      reviewMissingEvidence: this.reviewMissingEvidence(),
    };
  }
}

export class HandoffEvidencePackageView {
  private constructor(
    private readonly snapshotValue: HandoffPackageSnapshot,
    private readonly coverageValue: HandoffEvidenceCoverage,
  ) {}

  static from(pkg: HandoffPackageSnapshot): HandoffEvidencePackageView {
    const snapshot = cloneHandoffPackageSnapshot(pkg);
    return new HandoffEvidencePackageView(snapshot, HandoffEvidenceCoverage.fromPackage(snapshot));
  }

  get snapshot(): HandoffPackageSnapshot {
    return cloneHandoffPackageSnapshot(this.snapshotValue);
  }

  coverage(): HandoffEvidenceCoverage {
    return this.coverageValue;
  }

  hasContinuationState(): boolean {
    return this.coverage().hasContinuationState();
  }

  continuationStateId(): string | undefined {
    return this.snapshot.continuationStateId;
  }

  reusableRefIds(): readonly string[] {
    return this.snapshot.context?.reusable.map(ref => ref.id) ?? [];
  }

  neverPropagateRefIds(): readonly string[] {
    return this.snapshot.context?.neverPropagate.map(ref => ref.id) ?? [];
  }

  changedFiles(): readonly string[] {
    return this.snapshot.summary.files;
  }

  producesWorkspaceEditPlan(): boolean {
    return this.coverage().producesWorkspaceEditPlan();
  }

  requiresReviewBeforeReload(): boolean {
    return this.coverage().requiresReviewBeforeReload();
  }

  reviewMissingEvidence(): readonly string[] {
    return this.coverage().reviewMissingEvidence();
  }

  hasBlockedContinuationMatch(): boolean {
    return this.coverage().hasBlockedContinuationMatch();
  }

  reloadAnchorRef(): string {
    return this.coverage().reloadAnchorRef();
  }
}

function draft(input: Omit<HandoffReloadRequestDraft, 'ruleId'> & { readonly ruleId: string }): HandoffReloadRequestDraft {
  return input;
}

export class ContinuationLoadedTraceRule implements HandoffEvidenceRule {
  readonly id = 'continuation_loaded_trace';

  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[] {
    const coverage = input.packageView.coverage();
    if (!coverage.hasContinuationState() || input.traces.has('continuation_loaded')) return [];
    const continuationStateId = input.packageView.continuationStateId();
    return [draft({
      ruleId: this.id,
      reason: 'missing_evidence',
      severity: 'warning',
      summary: 'Continuation state가 사용됐지만 continuation_loaded trace가 없습니다.',
      missingEvidence: ['continuation_loaded trace'],
      requiredContextKinds: ['session_summary', 'runtime_trace'],
      includeRefs: continuationStateId ? [continuationStateId] : [],
      suggestedFields: ['Context', 'Revision history'],
    })];
  }
}

export class ReusableContextPackageTraceRule implements HandoffEvidenceRule {
  readonly id = 'reusable_context_package_trace';

  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[] {
    const reusableRefs = input.packageView.reusableRefIds();
    if (!reusableRefs.length || input.traces.has('handoff_package_created')) return [];
    return [draft({
      ruleId: this.id,
      reason: 'missing_evidence',
      severity: 'warning',
      summary: '재사용 가능한 context ref가 있지만 handoff package 생성 trace가 없습니다.',
      missingEvidence: ['handoff_package_created trace'],
      requiredContextKinds: ['handoff_document', 'runtime_trace'],
      includeRefs: reusableRefs,
      suggestedFields: ['Decisions', 'Next actions'],
    })];
  }
}

export class FilteredContextTraceRule implements HandoffEvidenceRule {
  readonly id = 'filtered_context_trace';

  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[] {
    const neverPropagateRefs = input.packageView.neverPropagateRefIds();
    if (!neverPropagateRefs.length || input.traces.has('handoff_context_filtered')) return [];
    return [draft({
      ruleId: this.id,
      reason: 'filtered_context_unexplained',
      severity: 'warning',
      summary: '제외된 handoff context가 있지만 필터링 근거 trace가 없습니다.',
      missingEvidence: ['handoff_context_filtered trace'],
      requiredContextKinds: ['handoff_document', 'runtime_trace'],
      excludeRefs: neverPropagateRefs,
      suggestedFields: ['Context mines'],
    })];
  }
}

export class StaleContextExclusionRule implements HandoffEvidenceRule {
  readonly id = 'stale_context_exclusion';

  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[] {
    const neverPropagateRefs = input.packageView.neverPropagateRefIds();
    if (!neverPropagateRefs.length || !input.traces.has('handoff_context_filtered')) return [];
    return [draft({
      ruleId: this.id,
      reason: 'stale_context_loaded',
      severity: 'info',
      summary: 'stale context가 제외되어 다음 reload에서도 제외 목록을 유지해야 합니다.',
      missingEvidence: [],
      requiredContextKinds: ['handoff_document', 'runtime_trace'],
      excludeRefs: neverPropagateRefs,
    })];
  }
}

export class WorkspaceEditVerificationRule implements HandoffEvidenceRule {
  readonly id = 'workspace_edit_verification';

  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[] {
    const coverage = input.packageView.coverage();
    if (!coverage.producesWorkspaceEditPlan() || input.traces.hasSuccessful('verification')) return [];
    return [draft({
      ruleId: this.id,
      reason: 'verification_missing',
      severity: 'warning',
      summary: 'workspace edit handoff에 검증 trace가 없어 다음 reload에서 verification evidence가 필요합니다.',
      missingEvidence: ['verification trace'],
      requiredContextKinds: ['workspace_diff', 'runtime_trace'],
      includeRefs: input.packageView.changedFiles(),
      suggestedFields: ['Verification'],
    })];
  }
}

export class BlockedHandoffReviewRule implements HandoffEvidenceRule {
  readonly id = 'blocked_handoff_review';

  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[] {
    const coverage = input.packageView.coverage();
    if (!coverage.requiresReviewBeforeReload()) return [];
    return [draft({
      ruleId: this.id,
      reason: 'blocked_handoff_requires_review',
      severity: 'blocking',
      summary: `handoff package status=${input.packageView.snapshot.status} 상태라 reload 전 handoff_review가 필요합니다.`,
      missingEvidence: coverage.reviewMissingEvidence(),
      requiredContextKinds: ['handoff_document', 'runtime_trace'],
      includeRefs: [input.packageView.snapshot.id],
      requireOperatorReview: true,
      suggestedFields: ['Status', 'Blockers', 'Next actions'],
    })];
  }
}

export class ContinuationStateMismatchRule implements HandoffEvidenceRule {
  readonly id = 'continuation_state_mismatch';

  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[] {
    const coverage = input.packageView.coverage();
    if (!coverage.hasBlockedContinuationMatch()) return [];
    return [draft({
      ruleId: this.id,
      reason: 'handoff_state_mismatch',
      severity: 'blocking',
      summary: 'Continuation state match가 blocked라 최신 handoff/context reload가 필요합니다.',
      missingEvidence: ['fresh continuation state', 'latest handoff package'],
      requiredContextKinds: ['session_summary', 'handoff_document', 'runtime_trace'],
      includeRefs: [coverage.reloadAnchorRef()],
      requireOperatorReview: true,
      suggestedFields: ['Diagnosis', 'Next actions'],
    })];
  }
}

export function createDefaultHandoffEvidenceRules(): readonly HandoffEvidenceRule[] {
  return [
    new ContinuationLoadedTraceRule(),
    new ReusableContextPackageTraceRule(),
    new FilteredContextTraceRule(),
    new StaleContextExclusionRule(),
    new WorkspaceEditVerificationRule(),
    new BlockedHandoffReviewRule(),
    new ContinuationStateMismatchRule(),
  ];
}

export class HandoffReloadRequestMaterializer implements HandoffReloadRequestMaterialization {
  materialize(input: {
    readonly request: HandoffEvidenceGateInput;
    readonly draft: HandoffReloadRequestDraft;
    readonly index: number;
  }): HandoffReloadRequest {
    return {
      id: this.requestId(input.request, input.index, input.draft.reason),
      handoffPackageId: input.request.handoffPackage?.id,
      continuationStateId: input.request.handoffPackage?.continuationStateId,
      runId: input.request.runId,
      requestRefId: input.request.requestRefId ?? input.request.handoffPackage?.task.requestRefId,
      severity: input.draft.severity,
      reason: input.draft.reason,
      summary: input.draft.summary,
      missingEvidence: input.draft.missingEvidence,
      reloadPlan: {
        requiredContextKinds: input.draft.requiredContextKinds,
        includeRefs: input.draft.includeRefs ?? [],
        excludeRefs: input.draft.excludeRefs ?? [],
        preferLatestHandoff: true,
        requireOperatorReview: input.draft.requireOperatorReview ?? input.draft.severity === 'blocking',
      },
      suggestedHandoffUpdate: input.draft.suggestedFields?.length ? {
        fields: input.draft.suggestedFields,
        reason: 'Reload 결과가 검증되면 handoff projection에 반영합니다.',
      } : undefined,
      status: 'open',
      createdAt: input.request.now ?? new Date().toISOString(),
    };
  }

  private requestId(input: HandoffEvidenceGateInput, index: number, reason: string): string {
    const base = input.handoffPackage?.id ?? input.runId;
    return `reload-${base}-${reason}-${index + 1}`.replace(/[^a-zA-Z0-9_.:-]+/g, '-');
  }
}

export interface HandoffReloadRequestMaterialization {
  materialize(input: {
    readonly request: HandoffEvidenceGateInput;
    readonly draft: HandoffReloadRequestDraft;
    readonly index: number;
  }): HandoffReloadRequest;
}

const cloneReloadRequest = (request: HandoffReloadRequest): HandoffReloadRequest => ({
  ...request,
  missingEvidence: [...request.missingEvidence],
  reloadPlan: {
    requiredContextKinds: [...request.reloadPlan.requiredContextKinds],
    includeRefs: [...request.reloadPlan.includeRefs],
    excludeRefs: [...request.reloadPlan.excludeRefs],
    preferLatestHandoff: request.reloadPlan.preferLatestHandoff,
    requireOperatorReview: request.reloadPlan.requireOperatorReview,
  },
  suggestedHandoffUpdate: request.suggestedHandoffUpdate
    ? {
        fields: [...request.suggestedHandoffUpdate.fields],
        reason: request.suggestedHandoffUpdate.reason,
      }
    : undefined,
});

const cloneEvidenceTrace = (trace: HandoffEvidenceTraceInput): HandoffEvidenceTraceInput => ({
  ...trace,
  detail: cloneEvidencePayload(trace.detail),
});

const cloneHandoffPackageSnapshot = (snapshot: HandoffPackageSnapshot): HandoffPackageSnapshot =>
  cloneEvidencePayload(snapshot);

const cloneEvidencePayload = <T>(payload: T): T =>
  cloneUnknown(payload) as T;

const cloneUnknown = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (value instanceof Date) {
    return new Date(value);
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

export class HandoffEvidenceGateOutcome {
  private constructor(private readonly value: HandoffEvidenceGateOutcomeSnapshot) {}

  static from(report: HandoffEvidenceGateReport): HandoffEvidenceGateOutcome {
    return new HandoffEvidenceGateOutcome({
      status: report.status,
      reloadRequests: report.reloadRequests.map(cloneReloadRequest),
      missingEvidence: [...report.missingEvidence],
      recommendedAction: report.recommendedAction,
    });
  }

  status(): HandoffEvidenceGateReport['status'] {
    return this.value.status;
  }

  recommendedAction(): HandoffEvidenceGateReport['recommendedAction'] {
    return this.value.recommendedAction;
  }

  passed(): boolean {
    return this.value.status === 'passed';
  }

  requiresContextReload(): boolean {
    return this.value.recommendedAction === 'reload_context';
  }

  requiresHandoffReview(): boolean {
    return this.value.recommendedAction === 'open_handoff_review';
  }

  reloadRequests(): readonly HandoffReloadRequest[] {
    return this.value.reloadRequests.map(cloneReloadRequest);
  }

  missingEvidence(): readonly string[] {
    return [...this.value.missingEvidence];
  }

  report(): HandoffEvidenceGateReport {
    return {
      status: this.value.status,
      reloadRequests: this.reloadRequests(),
      missingEvidence: this.missingEvidence(),
      recommendedAction: this.value.recommendedAction,
    };
  }
}

export class HandoffEvidenceReloadAssessment {
  private constructor(
    private readonly reloadRequestValues: readonly HandoffReloadRequest[],
  ) {}

  static from(reloadRequests: readonly HandoffReloadRequest[]): HandoffEvidenceReloadAssessment {
    return new HandoffEvidenceReloadAssessment(reloadRequests.map(cloneReloadRequest));
  }

  status(): HandoffEvidenceGateReport['status'] {
    if (this.hasBlockingRequest()) return 'failed';
    if (this.hasWarningRequest()) return 'warning';
    return 'passed';
  }

  recommendedAction(): HandoffEvidenceGateReport['recommendedAction'] {
    if (this.hasBlockingRequest()) return 'open_handoff_review';
    if (this.hasWarningRequest()) return 'reload_context';
    return 'continue';
  }

  missingEvidence(): readonly string[] {
    return [...new Set(this.reloadRequestValues.flatMap(request => request.missingEvidence))];
  }

  blockingRequestCount(): number {
    return this.reloadRequestValues.filter(request => this.isBlockingRequest(request)).length;
  }

  warningRequestCount(): number {
    return this.reloadRequestValues.filter(request => this.isWarningRequest(request)).length;
  }

  snapshot(): HandoffEvidenceReloadAssessmentSnapshot {
    return {
      status: this.status(),
      missingEvidence: this.missingEvidence(),
      recommendedAction: this.recommendedAction(),
      blockingRequestCount: this.blockingRequestCount(),
      warningRequestCount: this.warningRequestCount(),
    };
  }

  private hasBlockingRequest(): boolean {
    return this.reloadRequestValues.some(request => this.isBlockingRequest(request));
  }

  private hasWarningRequest(): boolean {
    return this.reloadRequestValues.some(request => this.isWarningRequest(request));
  }

  private isBlockingRequest(request: HandoffReloadRequest): boolean {
    return request.severity === 'blocking';
  }

  private isWarningRequest(request: HandoffReloadRequest): boolean {
    return request.severity === 'warning';
  }
}

export class HandoffEvidenceGateEvaluator {
  private readonly ruleSet: HandoffEvidenceRuleSet;

  constructor(
    rules: readonly HandoffEvidenceRule[],
    private readonly reloadRequests: HandoffReloadRequestMaterialization,
  ) {
    this.ruleSet = HandoffEvidenceRuleSet.from(rules);
  }

  outcome(input: HandoffEvidenceGateInput): HandoffEvidenceGateOutcome {
    if (!input.handoffPackage) {
      return HandoffEvidenceGateOutcome.from({
        status: 'passed',
        reloadRequests: [],
        missingEvidence: [],
        recommendedAction: 'continue',
      });
    }

    const ruleInput: HandoffEvidenceRuleInput = {
      request: input,
      traces: HandoffEvidenceTraceSet.from(input.traces),
      packageView: HandoffEvidencePackageView.from(input.handoffPackage),
    };
    const drafts = this.ruleSet.evaluate(ruleInput);
    const reloadRequests = drafts.map((draft, index) =>
      this.reloadRequests.materialize({ request: input, draft, index }),
    );
    const assessment = HandoffEvidenceReloadAssessment.from(reloadRequests);
    return HandoffEvidenceGateOutcome.from({
      status: assessment.status(),
      reloadRequests,
      missingEvidence: assessment.missingEvidence(),
      recommendedAction: assessment.recommendedAction(),
    });
  }

  evaluate(input: HandoffEvidenceGateInput): HandoffEvidenceGateReport {
    return this.outcome(input).report();
  }
}

class HandoffEvidenceRuleSet {
  private constructor(private readonly rules: readonly HandoffEvidenceRule[]) {}

  static from(rules: readonly HandoffEvidenceRule[]): HandoffEvidenceRuleSet {
    return new HandoffEvidenceRuleSet([...rules]);
  }

  evaluate(input: HandoffEvidenceRuleInput): readonly HandoffReloadRequestDraft[] {
    return this.rules.flatMap(rule => rule.evaluate(input));
  }
}
