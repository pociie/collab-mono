export type HandoffContextPropagation =
  | 'initial'
  | 'private'
  | 'reusable'
  | 'synthesis_only'
  | 'never';

export type HandoffContextFreshness =
  | 'fresh'
  | 'possibly_stale'
  | 'stale';

export type HandoffContextRefKind =
  | 'workspace_file'
  | 'workspace_diff'
  | 'tool_result'
  | 'session_summary'
  | 'handoff_document'
  | 'review_packet'
  | 'approval_record'
  | 'agent_instruction'
  | 'runtime_trace';

export interface HandoffContextRef {
  readonly id: string;
  readonly kind: HandoffContextRefKind;
  readonly label: string;
  readonly source: 'user' | 'artifact' | 'session_store' | 'runtime_trace' | 'tool_runtime' | 'quality_observer';
  readonly path?: string;
  readonly digest?: string;
  readonly freshness: HandoffContextFreshness;
  readonly propagation: HandoffContextPropagation;
  readonly reason: string;
}

export interface HandoffRevision {
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly changes: readonly {
    readonly at: string;
    readonly author: 'user' | 'orchestrator' | 'subagent' | 'review_agent' | 'policy';
    readonly reason: string;
    readonly changedFields: readonly string[];
    readonly supersededAssumption?: string;
  }[];
}

export interface SessionContinuationState {
  readonly id: string;
  readonly requestRefId: string;
  readonly runId?: string;
  readonly projectId?: string;
  readonly missionId?: string;
  readonly status: 'active' | 'paused' | 'blocked' | 'completed' | 'resolved' | 'superseded';
  readonly title: string;
  readonly summary: string;
  readonly currentDiagnosis?: string;
  readonly changedFiles: readonly {
    readonly path: string;
    readonly reason: string;
    readonly digest?: string;
  }[];
  readonly decisions: readonly {
    readonly id: string;
    readonly summary: string;
    readonly evidenceRefs: readonly string[];
    readonly madeAt: string;
  }[];
  readonly rejectedApproaches: readonly {
    readonly summary: string;
    readonly reason: string;
    readonly evidenceRefs: readonly string[];
  }[];
  readonly blockers: readonly {
    readonly kind: 'missing_context' | 'approval_required' | 'test_failure' | 'policy_block' | 'unknown';
    readonly summary: string;
    readonly requiredAction?: string;
  }[];
  readonly nextActions: readonly {
    readonly summary: string;
    readonly targetAgentHint?: string;
    readonly requiredContextKinds: readonly string[];
  }[];
  readonly reusableContextRefs: readonly HandoffContextRef[];
  readonly staleContextRefs: readonly HandoffContextRef[];
  readonly lastRouteContractId?: string;
  readonly lastHandoffPackageIds: readonly string[];
  readonly revision: HandoffRevision;
  readonly updatedAt: string;
}

export interface HandoffContextBuckets {
  readonly initial: readonly HandoffContextRef[];
  readonly private: readonly HandoffContextRef[];
  readonly reusable: readonly HandoffContextRef[];
  readonly synthesisOnly: readonly HandoffContextRef[];
  readonly neverPropagate: readonly HandoffContextRef[];
}

export interface ContinuationStateReuseReview {
  readonly status: 'matched' | 'stale' | 'blocked';
  readonly score: number;
  readonly reusedRefs: readonly HandoffContextRef[];
  readonly staleRefs: readonly HandoffContextRef[];
  readonly rejectedRefs: readonly HandoffContextRef[];
  readonly blockers: readonly {
    readonly kind: 'missing_context' | 'approval_required' | 'test_failure' | 'policy_block' | 'unknown';
    readonly summary: string;
    readonly requiredAction?: string;
  }[];
  readonly reasons: readonly string[];
}

function cloneReuseReview(review: ContinuationStateReuseReview | undefined): ContinuationStateReuseReview | undefined {
  if (!review) return undefined;
  return {
    status: review.status,
    score: review.score,
    reusedRefs: review.reusedRefs.map(cloneContextRef),
    staleRefs: review.staleRefs.map(cloneContextRef),
    rejectedRefs: review.rejectedRefs.map(cloneContextRef),
    blockers: review.blockers.map(blocker => ({ ...blocker })),
    reasons: [...review.reasons],
  };
}

export class ContinuationReuseReview {
  private constructor(private readonly review: ContinuationStateReuseReview) {}

  static from(review: ContinuationStateReuseReview): ContinuationReuseReview {
    return new ContinuationReuseReview(cloneReuseReview(review)!);
  }

  status(): ContinuationStateReuseReview['status'] {
    return this.review.status;
  }

  matched(): boolean {
    return this.review.status === 'matched';
  }

  blocked(): boolean {
    return this.review.status === 'blocked';
  }

  stale(): boolean {
    return this.review.status === 'stale';
  }

  score(): number {
    return this.review.score;
  }

  hasReusableContext(): boolean {
    return this.review.reusedRefs.length > 0;
  }

  hasRejectedContext(): boolean {
    return this.review.rejectedRefs.length > 0;
  }

  hasBlockers(): boolean {
    return this.review.blockers.length > 0;
  }

  snapshot(): ContinuationStateReuseReview {
    return cloneReuseReview(this.review)!;
  }
}

export interface HandoffContinuationDiagnosis {
  readonly currentUnderstanding?: string;
  readonly rejectedApproaches: readonly string[];
  readonly contextMines: readonly string[];
}

export interface ContinuationAvailabilitySnapshot {
  readonly status: SessionContinuationState['status'];
  readonly canContinue: boolean;
  readonly freshness: HandoffContextFreshness;
  readonly propagation: HandoffContextPropagation;
  readonly reasons: readonly string[];
}

export class ContinuationAvailability {
  private constructor(
    private readonly statusValue: SessionContinuationState['status'],
    private readonly reasonsValue: readonly string[],
  ) {}

  static fromStatus(status: SessionContinuationState['status']): ContinuationAvailability {
    const canContinue = status !== 'completed' && status !== 'resolved' && status !== 'superseded';
    const reasons = canContinue
      ? [`Continuation state ${status} can be reused.`]
      : [`Continuation state ${status} cannot be reused directly.`];
    return new ContinuationAvailability(status, reasons);
  }

  status(): SessionContinuationState['status'] {
    return this.statusValue;
  }

  canContinue(): boolean {
    return this.statusValue !== 'completed' &&
      this.statusValue !== 'resolved' &&
      this.statusValue !== 'superseded';
  }

  contextFreshness(): HandoffContextFreshness {
    return this.canContinue() ? 'fresh' : 'possibly_stale';
  }

  contextPropagation(): HandoffContextPropagation {
    return this.canContinue() ? 'reusable' : 'never';
  }

  reasons(): readonly string[] {
    return [...this.reasonsValue];
  }

  snapshot(): ContinuationAvailabilitySnapshot {
    return {
      status: this.statusValue,
      canContinue: this.canContinue(),
      freshness: this.contextFreshness(),
      propagation: this.contextPropagation(),
      reasons: this.reasons(),
    };
  }
}

export type HandoffReloadRequestReason =
  | 'missing_evidence'
  | 'stale_context_loaded'
  | 'filtered_context_unexplained'
  | 'verification_missing'
  | 'handoff_state_mismatch'
  | 'blocked_handoff_requires_review';

export interface HandoffReloadRequest {
  readonly id: string;
  readonly handoffPackageId?: string;
  readonly continuationStateId?: string;
  readonly runId: string;
  readonly requestRefId?: string;
  readonly severity: 'info' | 'warning' | 'blocking';
  readonly reason: HandoffReloadRequestReason;
  readonly summary: string;
  readonly missingEvidence: readonly string[];
  readonly reloadPlan: {
    readonly requiredContextKinds: readonly HandoffContextRefKind[];
    readonly includeRefs: readonly string[];
    readonly excludeRefs: readonly string[];
    readonly preferLatestHandoff: boolean;
    readonly requireOperatorReview: boolean;
  };
  readonly suggestedHandoffUpdate?: {
    readonly fields: readonly string[];
    readonly reason: string;
  };
  readonly status: 'open' | 'loaded' | 'resolved' | 'dismissed';
  readonly createdAt: string;
}

export interface HandoffReloadPlan {
  readonly requestIds: readonly string[];
  readonly includeRefIds: readonly string[];
  readonly excludeRefIds: readonly string[];
  readonly requiredContextKinds: readonly HandoffContextRefKind[];
  readonly requiresOperatorReview: boolean;
}

export function createInitialHandoffRevision(now: string): HandoffRevision {
  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    changes: [],
  };
}

function cloneContextRef(ref: HandoffContextRef): HandoffContextRef {
  return { ...ref };
}

function cloneRevision(revision: HandoffRevision): HandoffRevision {
  return {
    ...revision,
    changes: revision.changes.map(change => ({
      ...change,
      changedFields: [...change.changedFields],
    })),
  };
}

function cloneContinuationState(state: SessionContinuationState): SessionContinuationState {
  return {
    ...state,
    changedFiles: state.changedFiles.map(file => ({ ...file })),
    decisions: state.decisions.map(decision => ({
      ...decision,
      evidenceRefs: [...decision.evidenceRefs],
    })),
    rejectedApproaches: state.rejectedApproaches.map(approach => ({
      ...approach,
      evidenceRefs: [...approach.evidenceRefs],
    })),
    blockers: state.blockers.map(blocker => ({ ...blocker })),
    nextActions: state.nextActions.map(action => ({
      ...action,
      requiredContextKinds: [...action.requiredContextKinds],
    })),
    reusableContextRefs: state.reusableContextRefs.map(cloneContextRef),
    staleContextRefs: state.staleContextRefs.map(cloneContextRef),
    lastHandoffPackageIds: [...state.lastHandoffPackageIds],
    revision: cloneRevision(state.revision),
  };
}

export class HandoffContextRefCollection {
  private constructor(private readonly refs: readonly HandoffContextRef[]) {}

  static from(refs: readonly HandoffContextRef[]): HandoffContextRefCollection {
    return new HandoffContextRefCollection(refs.map(cloneContextRef));
  }

  bucket(): HandoffContextBuckets {
    return {
      initial: this.refs.filter(ref => ref.propagation === 'initial').map(cloneContextRef),
      private: this.refs.filter(ref => ref.propagation === 'private').map(cloneContextRef),
      reusable: this.refs.filter(ref => ref.propagation === 'reusable').map(cloneContextRef),
      synthesisOnly: this.refs.filter(ref => ref.propagation === 'synthesis_only').map(cloneContextRef),
      neverPropagate: this.refs
        .filter(ref => ref.propagation === 'never' || ref.freshness === 'stale')
        .map(cloneContextRef),
    };
  }

  toArray(): HandoffContextRef[] {
    return this.refs.map(cloneContextRef);
  }
}

export class HandoffContinuationState {
  private constructor(private readonly state: SessionContinuationState) {}

  static from(state: SessionContinuationState): HandoffContinuationState {
    return new HandoffContinuationState(cloneContinuationState(state));
  }

  availability(): ContinuationAvailability {
    return ContinuationAvailability.fromStatus(this.state.status);
  }

  isActionable(): boolean {
    return this.availability().canContinue();
  }

  reuseReviewOutcome(input: {
    readonly route?: string;
    readonly workspacePath?: string;
  } = {}): ContinuationReuseReview {
    const availability = this.availability();
    const actionable = availability.canContinue();
    const score = this.scoreFor(input);
    const staleRefs = [
      ...this.state.staleContextRefs.map(cloneContextRef),
      ...this.state.reusableContextRefs
        .filter(ref => ref.freshness === 'stale' || ref.propagation === 'never')
        .map(cloneContextRef),
    ];
    const reusedRefs = actionable
      ? this.state.reusableContextRefs
        .filter(ref => ref.freshness !== 'stale' && ref.propagation !== 'never')
        .map(cloneContextRef)
      : [];
    const blockers = [
      ...this.state.blockers.map(blocker => ({ ...blocker })),
      ...(!actionable ? [{
        kind: 'missing_context' as const,
        summary: `Continuation state ${this.state.status} 상태는 직접 이어받을 수 없습니다.`,
        requiredAction: '최신 handoff 또는 새 작업 지시를 확인합니다.',
      }] : []),
      ...(score < 0.5 ? [{
        kind: 'missing_context' as const,
        summary: `Continuation state match score ${Math.round(score * 100)}%가 기준보다 낮습니다.`,
        requiredAction: '현재 작업과 연결되는 최신 context ref를 추가합니다.',
      }] : []),
    ];
    const reasons = [
      `state=${this.state.status}`,
      `score=${Math.round(score * 100)}%`,
      `reusable=${reusedRefs.length}`,
      `stale=${staleRefs.length}`,
      ...(this.state.lastRouteContractId ? [`lastRoute=${this.state.lastRouteContractId}`] : []),
    ];
    return ContinuationReuseReview.from({
      status: blockers.length > 0 ? 'blocked' : staleRefs.length > 0 ? 'stale' : 'matched',
      score,
      reusedRefs,
      staleRefs,
      rejectedRefs: staleRefs.map(ref => ({
        ...ref,
        freshness: 'stale',
        propagation: 'never',
      })),
      blockers,
      reasons,
    });
  }

  reuseReview(input: {
    readonly route?: string;
    readonly workspacePath?: string;
  } = {}): ContinuationStateReuseReview {
    return this.reuseReviewOutcome(input).snapshot();
  }

  contextRefs(): HandoffContextRef[] {
    return [
      {
        id: `continuation-${this.state.id}`,
        kind: 'session_summary',
        label: this.state.title,
        source: 'session_store',
        freshness: this.availability().contextFreshness(),
        propagation: this.availability().contextPropagation(),
        reason: this.state.summary,
      },
      ...this.state.reusableContextRefs.map(cloneContextRef),
      ...this.state.staleContextRefs.map(ref => ({
        ...ref,
        freshness: 'stale' as const,
        propagation: 'never' as const,
      })),
    ];
  }

  toSnapshot(): SessionContinuationState {
    return cloneContinuationState(this.state);
  }

  private scoreFor(input: {
    readonly route?: string;
    readonly workspacePath?: string;
  }): number {
    let score = 0.45;
    if (this.availability().canContinue()) score += 0.25;
    if (this.state.reusableContextRefs.length > 0 || this.state.decisions.length > 0) score += 0.15;
    if (this.state.nextActions.length > 0) score += 0.1;
    if (this.state.blockers.length > 0) score -= 0.15;
    if (this.state.staleContextRefs.length > 0) score -= Math.min(0.2, this.state.staleContextRefs.length * 0.05);
    if (input.route && this.state.lastRouteContractId && this.state.lastRouteContractId.includes(input.route)) score += 0.05;
    if (input.workspacePath && this.state.changedFiles.length > 0) score += 0.05;
    return Math.max(0, Math.min(1, Number(score.toFixed(2))));
  }
}

export class HandoffContinuationReview {
  private constructor(
    private readonly reviewValue: ContinuationReuseReview | undefined,
    private readonly refValues: readonly HandoffContextRef[],
    private readonly state?: SessionContinuationState,
  ) {}

  static none(): HandoffContinuationReview {
    return new HandoffContinuationReview(undefined, [], undefined);
  }

  static from(input: {
    readonly continuationState?: SessionContinuationState;
    readonly route?: string;
    readonly workspacePath?: string;
  }): HandoffContinuationReview {
    if (!input.continuationState) return HandoffContinuationReview.none();
    const continuation = HandoffContinuationState.from(input.continuationState);
    return new HandoffContinuationReview(
      continuation.reuseReviewOutcome({
        route: input.route,
        workspacePath: input.workspacePath,
      }),
      continuation.contextRefs(),
      continuation.toSnapshot(),
    );
  }

  reviewOutcome(): ContinuationReuseReview | undefined {
    return this.reviewValue
      ? ContinuationReuseReview.from(this.reviewValue.snapshot())
      : undefined;
  }

  get review(): ContinuationStateReuseReview | undefined {
    return this.reviewOutcome()?.snapshot();
  }

  get refs(): readonly HandoffContextRef[] {
    return this.refValues.map(cloneContextRef);
  }

  diagnosis(input: {
    readonly excludedRefIds: readonly string[];
  }): HandoffContinuationDiagnosis | undefined {
    if (!this.state) return undefined;
    const review = this.review;
    return {
      currentUnderstanding: this.state.currentDiagnosis ?? this.state.summary,
      rejectedApproaches: this.state.rejectedApproaches.map(item => `${item.summary}: ${item.reason}`),
      contextMines: [
        ...(review?.rejectedRefs.map(ref => `${ref.label}: stale context excluded`) ?? []),
        ...(input.excludedRefIds.map(id => `${id}: excluded by reload plan`)),
        ...this.state.blockers.map(blocker => `${blocker.kind}: ${blocker.summary}`),
      ],
    };
  }

  nextActions(): readonly string[] | undefined {
    return this.state?.nextActions.length
      ? this.state.nextActions.map(action => action.summary)
      : undefined;
  }
}

export function continuationStateActionable(state: SessionContinuationState): boolean {
  return HandoffContinuationState.from(state).isActionable();
}

export function evaluateContinuationStateReuse(input: {
  readonly state: SessionContinuationState;
  readonly route?: string;
  readonly workspacePath?: string;
}): ContinuationStateReuseReview {
  return HandoffContinuationState.from(input.state).reuseReviewOutcome({
    route: input.route,
    workspacePath: input.workspacePath,
  }).snapshot();
}

export function bucketHandoffContextRefs(refs: readonly HandoffContextRef[]): HandoffContextBuckets {
  return HandoffContextRefCollection.from(refs).bucket();
}

export function continuationContextRefs(state: SessionContinuationState): HandoffContextRef[] {
  return HandoffContinuationState.from(state).contextRefs();
}
