import { ContextPackageSupport } from './context-package-support.js';

export type ContextPackageLoadStatus =
  | 'planned'
  | 'loaded'
  | 'compacted'
  | 'skipped'
  | 'failed';

export type ContextPackageLoadKind =
  | 'workspace_root'
  | 'workspace_file'
  | 'workspace_directory'
  | 'workspace_context_file'
  | 'mission_doc'
  | 'git_diff'
  | 'session_recall'
  | 'agent_instruction'
  | 'handoff'
  | 'tool_result';

export type ContextPackageLoadSource =
  | 'user_mention'
  | 'hydrator'
  | 'artifact'
  | 'session_store'
  | 'tool_runtime'
  | 'workflow';

export type ContextPackageLoadPropagation =
  | 'orchestrator'
  | 'claimed_subagent'
  | 'review_subagent'
  | 'all_subagents';

export interface ContextPackageLoadRange {
  readonly startLine: number;
  readonly endLine: number;
  readonly truncated?: boolean;
}

export interface ContextPackageLoadRef {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly required: boolean;
  readonly status: ContextPackageLoadStatus;
}

export interface ContextPackageLoadPlanRef extends ContextPackageLoadRef {
  readonly kind: ContextPackageLoadKind;
  readonly source: ContextPackageLoadSource;
  readonly path?: string;
  readonly reason: string;
  readonly budgetKind?: string;
  readonly digest?: string;
  readonly range?: ContextPackageLoadRange;
  readonly propagateTo: ContextPackageLoadPropagation;
}

export type ContextPackageEvidenceRef =
  | {
      readonly kind: 'chat_message';
      readonly id: string;
      readonly label: string;
      readonly excerpt: string;
      readonly content: string;
    }
  | {
      readonly kind: 'workspace_file';
      readonly path: string;
      readonly name: string;
      readonly content?: string;
      readonly truncated?: boolean;
    }
  | {
      readonly kind: 'workspace_directory';
      readonly path: string;
      readonly name: string;
      readonly tree?: string;
      readonly fileCount?: number;
    }
  | {
      readonly kind: 'mission_doc';
      readonly id: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly body?: string;
    }
  | {
      readonly kind: 'git_diff';
      readonly id: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly summary?: string;
      readonly files?: readonly {
        readonly path: string;
        readonly additions?: number;
        readonly deletions?: number;
        readonly binary?: boolean;
        readonly status?: string;
        readonly patch?: string;
      }[];
    }
  | {
      readonly kind: 'orchestrator_run';
      readonly runId: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly userInstruction?: string;
      readonly finalAnswer?: string;
      readonly recalled?: boolean;
    }
  | {
      readonly kind: 'sub_agent_run';
      readonly runId: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly instruction?: string;
      readonly outputContent?: string;
      readonly recalled?: boolean;
    };

export interface ContextPackageAgentInstruction {
  readonly id: string;
  readonly name?: string;
}

export interface ContextPackageContinuationState {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly currentDiagnosis?: string;
  readonly decisions: readonly {
    readonly summary: string;
  }[];
  readonly nextActions: readonly {
    readonly summary: string;
  }[];
}

export interface ContextPackageHandoffSummary {
  readonly workflowDeclarationId: string;
  readonly status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
  readonly continuationStateId?: string;
  readonly initialContextRefCount: number;
  readonly reusableContextRefCount: number;
  readonly neverPropagateRefCount: number;
}

export interface ContextPackageReloadPlanSummary {
  readonly requestIds: readonly string[];
  readonly includeRefCount: number;
  readonly excludeRefCount: number;
  readonly requiresOperatorReview: boolean;
}

export type ContextPackageFindingKind =
  | 'missing'
  | 'stale'
  | 'risky'
  | 'misplaced'
  | 'redundant'
  | 'unsafe';

export interface ContextPackageFindingSnapshot {
  readonly id: string;
  readonly kind: ContextPackageFindingKind;
  readonly summary: string;
  readonly itemRefId?: string;
}

export interface ContextPackageReloadRequest {
  readonly id: string;
  readonly itemRefId?: string;
  readonly requiresOperatorReview?: boolean;
}

export interface ContextPackageContinuationLinkSnapshot {
  readonly handoffPackageRef: string;
  readonly continuationStateId?: string;
}

export interface ContextPackageSupportSnapshot {
  readonly supported: boolean;
  readonly missingRequiredLoadIds: readonly string[];
  readonly failedRequiredLoadIds: readonly string[];
  readonly findingIds: readonly string[];
  readonly requiresOperatorReview: boolean;
}

export interface ContextPackageLoadCoverageSnapshot {
  readonly loadCount: number;
  readonly requiredLoadIds: readonly string[];
  readonly failedLoadIds: readonly string[];
}

export interface ContextPackageHandoffStateSnapshot {
  readonly hasHandoff: boolean;
  readonly workflowDeclarationId?: string;
  readonly status?: ContextPackageHandoffSummary['status'];
  readonly continuationStateId?: string;
  readonly initialContextRefCount: number;
  readonly reusableContextRefCount: number;
  readonly neverPropagateRefCount: number;
  readonly ready: boolean;
  readonly blocked: boolean;
  readonly needsContext: boolean;
  readonly requiresApproval: boolean;
}

export interface ContextPackageReloadStateSnapshot {
  readonly hasReloadPlan: boolean;
  readonly requestIds: readonly string[];
  readonly requestCount: number;
  readonly includeRefCount: number;
  readonly excludeRefCount: number;
  readonly requiresOperatorReview: boolean;
}

export interface ContextPackageFindingsSnapshot {
  readonly findings: readonly ContextPackageFindingSnapshot[];
  readonly findingCount: number;
  readonly findingIds: readonly string[];
  readonly itemRefIds: readonly string[];
  readonly supportBlockingFindingIds: readonly string[];
}

export interface ContextPackageMaterialSummarySnapshot {
  readonly loadCoverage: ContextPackageLoadCoverageSnapshot;
  readonly handoffState: ContextPackageHandoffStateSnapshot;
  readonly reloadState: ContextPackageReloadStateSnapshot;
  readonly findings: ContextPackageFindingsSnapshot;
  readonly support: ContextPackageSupportSnapshot;
}

export interface ContextPackageBudgetSummary {
  readonly limits: Readonly<Record<string, number>>;
  readonly expectedUsage?: Readonly<Record<string, number>>;
}

export class ContextPackageBudget {
  private constructor(private readonly value: ContextPackageBudgetSummary) {}

  static from(input?: Partial<ContextPackageBudgetSummary>): ContextPackageBudget {
    return new ContextPackageBudget({
      limits: cloneRecord(input?.limits) ?? {},
      expectedUsage: cloneRecord(input?.expectedUsage),
    });
  }

  empty(): boolean {
    return Object.keys(this.value.limits).length === 0 &&
      Object.keys(this.value.expectedUsage ?? {}).length === 0;
  }

  limits(): Readonly<Record<string, number>> {
    return cloneRecord(this.value.limits) ?? {};
  }

  expectedUsage(): Readonly<Record<string, number>> | undefined {
    return cloneRecord(this.value.expectedUsage);
  }

  snapshot(): ContextPackageBudgetSummary {
    return {
      limits: this.limits(),
      expectedUsage: this.expectedUsage(),
    };
  }
}

export interface ContextPackageSnapshot {
  readonly id: string;
  readonly requestRefId: string;
  readonly loads: readonly ContextPackageLoadRef[];
  readonly handoff?: ContextPackageHandoffSummary;
  readonly reloadPlan?: ContextPackageReloadPlanSummary;
  readonly findings?: readonly ContextPackageFindingSnapshot[];
  readonly continuation?: ContextPackageContinuationLinkSnapshot;
  readonly budget: ContextPackageBudgetSummary;
}

export interface ContextPackageRefSnapshot {
  readonly id: string;
}

export class ContextPackageRef {
  private constructor(private readonly value: ContextPackageRefSnapshot) {}

  static from(input: ContextPackageRefSnapshot): ContextPackageRef {
    return new ContextPackageRef({ id: input.id });
  }

  id(): string {
    return this.value.id;
  }

  snapshot(): ContextPackageRefSnapshot {
    return { id: this.value.id };
  }
}

export interface ContextPackageAssemblyHandoffPlan {
  readonly workflowDeclarationId: string;
  readonly continuationStateId?: string;
  readonly summary: {
    readonly status: ContextPackageHandoffSummary['status'];
  };
  readonly initialLoad: readonly unknown[];
  readonly context?: {
    readonly reusable: readonly unknown[];
    readonly neverPropagate: readonly unknown[];
  };
  readonly reloadPlan?: {
    readonly requestIds: readonly string[];
    readonly includeRefIds: readonly string[];
    readonly excludeRefIds: readonly string[];
    readonly requiresOperatorReview: boolean;
  };
}

export interface ContextPackageAssemblyInput {
  readonly planId: string;
  readonly requestRefId: string;
  readonly contextLoads: readonly ContextPackageLoadPlanRef[];
  readonly handoff?: ContextPackageAssemblyHandoffPlan;
  readonly budget?: Partial<ContextPackageBudgetSummary>;
}

const cloneRecord = (
  record: Readonly<Record<string, number>> | undefined,
): Readonly<Record<string, number>> | undefined => record ? { ...record } : undefined;

const cloneLoad = (load: ContextPackageLoadRef): ContextPackageLoadRef => ({ ...load });

const cloneFinding = (finding: ContextPackageFindingSnapshot): ContextPackageFindingSnapshot => ({ ...finding });

const cloneContinuation = (
  continuation: ContextPackageContinuationLinkSnapshot | undefined,
): ContextPackageContinuationLinkSnapshot | undefined => continuation ? { ...continuation } : undefined;

const cloneReloadPlan = (
  reloadPlan: ContextPackageReloadPlanSummary | undefined,
): ContextPackageReloadPlanSummary | undefined => reloadPlan
  ? {
      ...reloadPlan,
      requestIds: [...reloadPlan.requestIds],
    }
  : undefined;

const cloneSnapshot = (snapshot: ContextPackageSnapshot): ContextPackageSnapshot => ({
  id: snapshot.id,
  requestRefId: snapshot.requestRefId,
  loads: snapshot.loads.map(cloneLoad),
  ...(snapshot.handoff ? { handoff: { ...snapshot.handoff } } : {}),
  ...(snapshot.reloadPlan ? { reloadPlan: cloneReloadPlan(snapshot.reloadPlan) } : {}),
  ...(snapshot.findings ? { findings: snapshot.findings.map(cloneFinding) } : {}),
  ...(snapshot.continuation ? { continuation: cloneContinuation(snapshot.continuation) } : {}),
  budget: {
    limits: cloneRecord(snapshot.budget.limits) ?? {},
    expectedUsage: cloneRecord(snapshot.budget.expectedUsage),
  },
});

export class ContextPackageLoadCoverage {
  private constructor(private readonly value: ContextPackageLoadCoverageSnapshot) {}

  static assess(loads: readonly ContextPackageLoadRef[]): ContextPackageLoadCoverage {
    return new ContextPackageLoadCoverage({
      loadCount: loads.length,
      requiredLoadIds: loads
        .filter(load => load.required)
        .map(load => load.id),
      failedLoadIds: loads
        .filter(load => load.status === 'failed')
        .map(load => load.id),
    });
  }

  loadCount(): number {
    return this.value.loadCount;
  }

  requiredLoadIds(): readonly string[] {
    return [...this.value.requiredLoadIds];
  }

  failedLoadIds(): readonly string[] {
    return [...this.value.failedLoadIds];
  }

  snapshot(): ContextPackageLoadCoverageSnapshot {
    return {
      loadCount: this.value.loadCount,
      requiredLoadIds: [...this.value.requiredLoadIds],
      failedLoadIds: [...this.value.failedLoadIds],
    };
  }
}

export class ContextPackageHandoffState {
  private constructor(private readonly value: ContextPackageHandoffStateSnapshot) {}

  static from(handoff: ContextPackageHandoffSummary | undefined): ContextPackageHandoffState {
    if (!handoff) {
      return new ContextPackageHandoffState({
        hasHandoff: false,
        initialContextRefCount: 0,
        reusableContextRefCount: 0,
        neverPropagateRefCount: 0,
        ready: false,
        blocked: false,
        needsContext: false,
        requiresApproval: false,
      });
    }

    return new ContextPackageHandoffState({
      hasHandoff: true,
      workflowDeclarationId: handoff.workflowDeclarationId,
      status: handoff.status,
      continuationStateId: handoff.continuationStateId,
      initialContextRefCount: handoff.initialContextRefCount,
      reusableContextRefCount: handoff.reusableContextRefCount,
      neverPropagateRefCount: handoff.neverPropagateRefCount,
      ready: handoff.status === 'ready',
      blocked: handoff.status === 'blocked',
      needsContext: handoff.status === 'needs_context',
      requiresApproval: handoff.status === 'needs_approval',
    });
  }

  hasHandoff(): boolean {
    return this.value.hasHandoff;
  }

  workflowDeclarationId(): string | undefined {
    return this.value.workflowDeclarationId;
  }

  status(): ContextPackageHandoffSummary['status'] | undefined {
    return this.value.status;
  }

  continuationStateId(): string | undefined {
    return this.value.continuationStateId;
  }

  initialContextRefCount(): number {
    return this.value.initialContextRefCount;
  }

  reusableContextRefCount(): number {
    return this.value.reusableContextRefCount;
  }

  neverPropagateRefCount(): number {
    return this.value.neverPropagateRefCount;
  }

  ready(): boolean {
    return this.value.ready;
  }

  blocked(): boolean {
    return this.value.blocked;
  }

  needsContext(): boolean {
    return this.value.needsContext;
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  snapshot(): ContextPackageHandoffStateSnapshot {
    return { ...this.value };
  }
}

export class ContextPackageReloadState {
  private constructor(private readonly value: ContextPackageReloadStateSnapshot) {}

  static from(reloadPlan: ContextPackageReloadPlanSummary | undefined): ContextPackageReloadState {
    if (!reloadPlan) {
      return new ContextPackageReloadState({
        hasReloadPlan: false,
        requestIds: [],
        requestCount: 0,
        includeRefCount: 0,
        excludeRefCount: 0,
        requiresOperatorReview: false,
      });
    }

    return new ContextPackageReloadState({
      hasReloadPlan: true,
      requestIds: [...reloadPlan.requestIds],
      requestCount: reloadPlan.requestIds.length,
      includeRefCount: reloadPlan.includeRefCount,
      excludeRefCount: reloadPlan.excludeRefCount,
      requiresOperatorReview: reloadPlan.requiresOperatorReview,
    });
  }

  hasReloadPlan(): boolean {
    return this.value.hasReloadPlan;
  }

  requestIds(): readonly string[] {
    return [...this.value.requestIds];
  }

  requestCount(): number {
    return this.value.requestCount;
  }

  includeRefCount(): number {
    return this.value.includeRefCount;
  }

  excludeRefCount(): number {
    return this.value.excludeRefCount;
  }

  requiresOperatorReview(): boolean {
    return this.value.requiresOperatorReview;
  }

  snapshot(): ContextPackageReloadStateSnapshot {
    return {
      ...this.value,
      requestIds: [...this.value.requestIds],
    };
  }
}

export class ContextPackageFindings {
  private constructor(private readonly findingsValue: readonly ContextPackageFindingSnapshot[]) {}

  static from(findings: readonly ContextPackageFindingSnapshot[] | undefined): ContextPackageFindings {
    return new ContextPackageFindings((findings ?? []).map(cloneFinding));
  }

  hasFindings(): boolean {
    return this.findingsValue.length > 0;
  }

  findingCount(): number {
    return this.findingsValue.length;
  }

  findingIds(): readonly string[] {
    return this.findingsValue.map(finding => finding.id);
  }

  itemRefIds(): readonly string[] {
    return this.findingsValue
      .map(finding => finding.itemRefId)
      .filter((itemRefId): itemRefId is string => itemRefId !== undefined);
  }

  supportBlockingFindingIds(): readonly string[] {
    return this.findingsValue
      .filter(finding => ContextPackageFindings.blocksContextSupport(finding))
      .map(finding => finding.id);
  }

  findings(): readonly ContextPackageFindingSnapshot[] {
    return this.findingsValue.map(cloneFinding);
  }

  snapshot(): ContextPackageFindingsSnapshot {
    return {
      findings: this.findings(),
      findingCount: this.findingCount(),
      findingIds: this.findingIds(),
      itemRefIds: this.itemRefIds(),
      supportBlockingFindingIds: this.supportBlockingFindingIds(),
    };
  }

  private static blocksContextSupport(finding: ContextPackageFindingSnapshot): boolean {
    return finding.kind === 'missing' || finding.kind === 'stale' || finding.kind === 'unsafe';
  }
}

export class ContextPackageMaterialSummary {
  private constructor(private readonly value: ContextPackageMaterialSummarySnapshot) {}

  static from(input: {
    readonly loadCoverage: ContextPackageLoadCoverage;
    readonly handoffState: ContextPackageHandoffState;
    readonly reloadState: ContextPackageReloadState;
    readonly findings: ContextPackageFindings;
    readonly support: ContextPackageSupport;
  }): ContextPackageMaterialSummary {
    return new ContextPackageMaterialSummary({
      loadCoverage: input.loadCoverage.snapshot(),
      handoffState: input.handoffState.snapshot(),
      reloadState: input.reloadState.snapshot(),
      findings: input.findings.snapshot(),
      support: input.support.snapshot(),
    });
  }

  supported(): boolean {
    return this.value.support.supported;
  }

  requiresOperatorReview(): boolean {
    return this.value.support.requiresOperatorReview || this.value.reloadState.requiresOperatorReview;
  }

  hasHandoff(): boolean {
    return this.value.handoffState.hasHandoff;
  }

  needsHandoffContext(): boolean {
    return this.value.handoffState.needsContext;
  }

  hasReloadRequests(): boolean {
    return this.value.reloadState.hasReloadPlan;
  }

  loadCount(): number {
    return this.value.loadCoverage.loadCount;
  }

  handoffStatus(): ContextPackageHandoffSummary['status'] | undefined {
    return this.value.handoffState.status;
  }

  reloadRequestCount(): number {
    return this.value.reloadState.requestCount;
  }

  hasSupportBlockingFindings(): boolean {
    return this.value.findings.supportBlockingFindingIds.length > 0;
  }

  missingRequiredLoadIds(): readonly string[] {
    return [...this.value.support.missingRequiredLoadIds];
  }

  failedRequiredLoadIds(): readonly string[] {
    return [...this.value.support.failedRequiredLoadIds];
  }

  reloadRequestIds(): readonly string[] {
    return [...this.value.reloadState.requestIds];
  }

  findingIds(): readonly string[] {
    return [...this.value.findings.findingIds];
  }

  snapshot(): ContextPackageMaterialSummarySnapshot {
    return {
      loadCoverage: {
        loadCount: this.value.loadCoverage.loadCount,
        requiredLoadIds: [...this.value.loadCoverage.requiredLoadIds],
        failedLoadIds: [...this.value.loadCoverage.failedLoadIds],
      },
      handoffState: { ...this.value.handoffState },
      reloadState: {
        ...this.value.reloadState,
        requestIds: [...this.value.reloadState.requestIds],
      },
      findings: {
        findings: this.value.findings.findings.map(cloneFinding),
        findingCount: this.value.findings.findingCount,
        findingIds: [...this.value.findings.findingIds],
        itemRefIds: [...this.value.findings.itemRefIds],
        supportBlockingFindingIds: [...this.value.findings.supportBlockingFindingIds],
      },
      support: {
        supported: this.value.support.supported,
        missingRequiredLoadIds: [...this.value.support.missingRequiredLoadIds],
        failedRequiredLoadIds: [...this.value.support.failedRequiredLoadIds],
        findingIds: [...this.value.support.findingIds],
        requiresOperatorReview: this.value.support.requiresOperatorReview,
      },
    };
  }
}

export class ContextPackageDigest {
  static stable(text: string | undefined): string | undefined {
    if (!text) return undefined;
    let hash = 0x811c9dc5;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193);
    }
    return `ctx-${(hash >>> 0).toString(16).padStart(8, '0')}-${text.length}`;
  }

  static range(text: string | undefined, truncated?: boolean): ContextPackageLoadRange | undefined {
    if (!text) return undefined;
    const lineCount = Math.max(1, text.split('\n').length);
    return { startLine: 1, endLine: lineCount, truncated };
  }

  static fromEvidenceRef(ref: ContextPackageEvidenceRef): Pick<ContextPackageLoadPlanRef, 'digest' | 'range'> {
    const source = ContextPackageDigest.sourceFor(ref);
    return {
      digest: ContextPackageDigest.stable(source),
      range: ContextPackageDigest.range(source, 'truncated' in ref ? ref.truncated : undefined),
    };
  }

  private static sourceFor(ref: ContextPackageEvidenceRef): string | undefined {
    switch (ref.kind) {
      case 'workspace_file':
        return ref.content;
      case 'workspace_directory':
        return ref.tree;
      case 'mission_doc':
        return ref.body ?? ref.excerpt;
      case 'git_diff':
        return [
          ref.summary ?? '',
          ...(ref.files ?? []).map(file => file.patch ?? `${file.path} +${file.additions ?? 0} -${file.deletions ?? 0}`),
        ].join('\n');
      case 'orchestrator_run':
        return ref.finalAnswer ?? ref.userInstruction ?? ref.excerpt;
      case 'sub_agent_run':
        return ref.outputContent ?? ref.instruction ?? ref.excerpt;
      case 'chat_message':
        return ref.content;
    }
  }
}

export class ContextPackageLoadPlan {
  static fromRuntimeMaterial(input: {
    readonly workspacePath?: string;
    readonly requiresWorkspaceRoot: boolean;
    readonly agent?: ContextPackageAgentInstruction;
    readonly agentSource?: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
    readonly continuationState?: ContextPackageContinuationState;
    readonly evidenceRefs?: readonly ContextPackageEvidenceRef[];
  }): ContextPackageLoadPlanSet {
    return ContextPackageLoadPlanSet.from([
      ...(input.workspacePath ? [ContextPackageLoadPlan.workspaceRoot({
        workspacePath: input.workspacePath,
        required: input.requiresWorkspaceRoot,
      })] : []),
      ...(input.agent ? [ContextPackageLoadPlan.agentInstruction({
        agent: input.agent,
        agentSource: input.agentSource,
      })] : []),
      ...(input.continuationState ? [ContextPackageLoadPlan.continuationState({
        continuationState: input.continuationState,
      })] : []),
      ...((input.evidenceRefs ?? []).map((ref, index) =>
        ContextPackageLoadPlan.fromEvidenceRef(ref, index),
      )),
    ]);
  }

  static workspaceRoot(input: {
    readonly workspacePath: string;
    readonly required: boolean;
  }): ContextPackageLoadPlanRef {
    return {
      id: 'context-workspace-root',
      kind: 'workspace_root',
      source: 'hydrator',
      label: '연결된 워크스페이스 루트',
      path: input.workspacePath,
      reason: 'workspace-bound 작업의 파일/도구 경계를 정합니다.',
      required: input.required,
      propagateTo: 'orchestrator',
      status: 'loaded',
    };
  }

  static agentInstruction(input: {
    readonly agent: ContextPackageAgentInstruction;
    readonly agentSource?: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
  }): ContextPackageLoadPlanRef {
    return {
      id: `context-agent-${input.agent.id}`,
      kind: 'agent_instruction',
      source: input.agentSource === 'compiled-artifact' ? 'artifact' : 'workflow',
      label: `${input.agent.name ?? input.agent.id} agent instruction`,
      reason: '선택된 agent의 역할과 작업 원칙을 subagent 실행에 반영합니다.',
      budgetKind: 'agentInstructions',
      required: true,
      propagateTo: 'claimed_subagent',
      status: 'planned',
    };
  }

  static continuationState(input: {
    readonly continuationState: ContextPackageContinuationState;
  }): ContextPackageLoadPlanRef {
    const state = input.continuationState;
    return {
      id: `context-continuation-${state.id}`,
      kind: 'session_recall',
      source: 'session_store',
      label: state.title,
      reason: `이전 작업 상태를 이어받습니다: ${state.summary}`,
      budgetKind: 'sessionRecall',
      digest: ContextPackageDigest.stable([
        state.summary,
        state.currentDiagnosis,
        ...state.decisions.map(item => item.summary),
        ...state.nextActions.map(item => item.summary),
      ].filter((item): item is string => Boolean(item)).join('\n')),
      required: false,
      propagateTo: 'claimed_subagent',
      status: 'loaded',
    };
  }

  static fromEvidenceRef(ref: ContextPackageEvidenceRef, index: number): ContextPackageLoadPlanRef {
    const digest = ContextPackageDigest.fromEvidenceRef(ref);
    if (ref.kind === 'workspace_file') {
      return {
        id: `context-${index}`,
        kind: 'workspace_file',
        source: 'hydrator',
        label: ref.name,
        path: ref.path,
        reason: '사용자 요청 또는 @mention으로 선택된 workspace file입니다.',
        budgetKind: 'explicitFileRefs',
        ...digest,
        required: true,
        propagateTo: 'claimed_subagent',
        status: 'loaded',
      };
    }
    if (ref.kind === 'workspace_directory') {
      return {
        id: `context-${index}`,
        kind: 'workspace_directory',
        source: 'hydrator',
        label: ref.name,
        path: ref.path,
        reason: '사용자 요청 또는 @mention으로 선택된 workspace directory입니다.',
        budgetKind: 'directoryTrees',
        ...digest,
        required: true,
        propagateTo: 'claimed_subagent',
        status: 'loaded',
      };
    }
    if (ref.kind === 'mission_doc') {
      return {
        id: `context-${index}`,
        kind: 'mission_doc',
        source: 'hydrator',
        label: ref.label,
        reason: 'mission 문서가 작업 근거로 선택되었습니다.',
        budgetKind: 'missionDocs',
        ...digest,
        required: true,
        propagateTo: 'claimed_subagent',
        status: 'loaded',
      };
    }
    if (ref.kind === 'git_diff') {
      return {
        id: `context-${index}`,
        kind: 'git_diff',
        source: 'hydrator',
        label: ref.label,
        reason: '현재 변경사항 검토를 위해 git diff가 선택되었습니다.',
        budgetKind: 'gitDiffs',
        ...digest,
        required: false,
        propagateTo: 'claimed_subagent',
        status: 'loaded',
      };
    }
    if (ref.kind === 'orchestrator_run' || ref.kind === 'sub_agent_run') {
      return {
        id: `context-${index}`,
        kind: 'session_recall',
        source: 'session_store',
        label: ref.label,
        reason: '이전 run이 session recall context로 선택되었습니다.',
        budgetKind: 'sessionRecall',
        ...digest,
        required: false,
        propagateTo: 'claimed_subagent',
        status: 'loaded',
      };
    }
    return {
      id: `context-${index}`,
      kind: 'workspace_context_file',
      source: 'user_mention',
      label: ref.label,
      reason: '사용자 대화 context가 실행 준비에 포함되었습니다.',
      ...digest,
      required: false,
      propagateTo: 'orchestrator',
      status: 'loaded',
    };
  }
}

export interface ContextPackageLoadPlanSetSnapshot {
  readonly loads: readonly ContextPackageLoadPlanRef[];
  readonly loadCount: number;
  readonly requiredLoadIds: readonly string[];
}

export class ContextPackageLoadPlanSet {
  private constructor(private readonly loadValues: readonly ContextPackageLoadPlanRef[]) {}

  static from(loads: readonly ContextPackageLoadPlanRef[]): ContextPackageLoadPlanSet {
    return new ContextPackageLoadPlanSet(loads.map(load => ContextPackageLoadPlanSet.cloneLoad(load)));
  }

  loads(): readonly ContextPackageLoadPlanRef[] {
    return this.loadValues.map(load => ContextPackageLoadPlanSet.cloneLoad(load));
  }

  loadCount(): number {
    return this.loadValues.length;
  }

  requiredLoadIds(): readonly string[] {
    return this.loadValues.filter(load => load.required).map(load => load.id);
  }

  snapshot(): ContextPackageLoadPlanSetSnapshot {
    return {
      loads: this.loads(),
      loadCount: this.loadCount(),
      requiredLoadIds: this.requiredLoadIds(),
    };
  }

  private static cloneLoad(load: ContextPackageLoadPlanRef): ContextPackageLoadPlanRef {
    return {
      ...load,
      range: load.range ? { ...load.range } : undefined,
    };
  }
}

export class ContextPackage {
  private constructor(private state: ContextPackageSnapshot) {}

  static fromAssembly(input: ContextPackageAssemblyInput): ContextPackage {
    return ContextPackage.fromSnapshot({
      id: `${input.planId}-context-package`,
      requestRefId: input.requestRefId,
      loads: input.contextLoads.map(load => ({
        id: load.id,
        kind: load.kind,
        label: load.label,
        required: load.required,
        status: load.status,
      })),
      handoff: input.handoff
        ? {
            workflowDeclarationId: input.handoff.workflowDeclarationId,
            status: input.handoff.summary.status,
            continuationStateId: input.handoff.continuationStateId,
            initialContextRefCount: input.handoff.initialLoad.length,
            reusableContextRefCount: input.handoff.context?.reusable.length ?? 0,
            neverPropagateRefCount: input.handoff.context?.neverPropagate.length ?? 0,
          }
        : undefined,
      reloadPlan: input.handoff?.reloadPlan
        ? {
            requestIds: input.handoff.reloadPlan.requestIds,
            includeRefCount: input.handoff.reloadPlan.includeRefIds.length,
            excludeRefCount: input.handoff.reloadPlan.excludeRefIds.length,
            requiresOperatorReview: input.handoff.reloadPlan.requiresOperatorReview,
          }
        : undefined,
      budget: ContextPackageBudget.from(input.budget).snapshot(),
    });
  }

  static fromSnapshot(snapshot: ContextPackageSnapshot): ContextPackage {
    return new ContextPackage(cloneSnapshot(snapshot));
  }

  ref(): ContextPackageRef {
    return ContextPackageRef.from({ id: this.state.id });
  }

  include(load: ContextPackageLoadRef): void {
    this.ensureLoadIsNew(load.id);
    this.state = {
      ...this.state,
      loads: [...this.state.loads, cloneLoad(load)],
    };
  }

  reject(itemRefId: string, finding: ContextPackageFindingSnapshot): void {
    this.ensureLoadExists(itemRefId);
    this.recordFinding({
      ...finding,
      itemRefId,
    });
  }

  linkContinuation(input: {
    readonly id: string;
    readonly continuationStateId?: string;
  }): void {
    this.state = {
      ...this.state,
      continuation: {
        handoffPackageRef: input.id,
        continuationStateId: input.continuationStateId,
      },
    };
  }

  requestReload(loadRequest: ContextPackageReloadRequest): void {
    this.ensureReloadTargetIsKnown(loadRequest);
    this.ensureReloadRequestIsNew(loadRequest.id);
    this.state = {
      ...this.state,
      reloadPlan: this.nextReloadPlan(loadRequest),
    };
  }

  recordFinding(finding: ContextPackageFindingSnapshot): void {
    this.ensureFindingIsNew(finding.id);
    this.state = {
      ...this.state,
      findings: [...(this.state.findings ?? []), cloneFinding(finding)],
    };
  }

  support(): ContextPackageSupport {
    return ContextPackageSupport.assess({
      loads: this.state.loads,
      findings: this.findingReview().findings(),
      requiresOperatorReview: this.requiresOperatorReview(),
    });
  }

  canSupport(): ContextPackageSupportSnapshot {
    return this.materialSummary().snapshot().support;
  }

  materialSummary(): ContextPackageMaterialSummary {
    return ContextPackageMaterialSummary.from({
      loadCoverage: this.loadCoverage(),
      handoffState: this.handoffState(),
      reloadState: this.reloadState(),
      findings: this.findingReview(),
      support: this.support(),
    });
  }

  loadCoverage(): ContextPackageLoadCoverage {
    return ContextPackageLoadCoverage.assess(this.state.loads);
  }

  loadCount(): number {
    return this.loadCoverage().loadCount();
  }

  requiredLoadIds(): readonly string[] {
    return this.loadCoverage().requiredLoadIds();
  }

  failedLoadIds(): readonly string[] {
    return this.loadCoverage().failedLoadIds();
  }

  handoffState(): ContextPackageHandoffState {
    return ContextPackageHandoffState.from(this.state.handoff);
  }

  handoffStatus(): ContextPackageHandoffSummary['status'] | undefined {
    return this.handoffState().status();
  }

  reloadState(): ContextPackageReloadState {
    return ContextPackageReloadState.from(this.state.reloadPlan);
  }

  reloadRequestIds(): readonly string[] {
    return this.reloadState().requestIds();
  }

  requiresOperatorReview(): boolean {
    return this.reloadState().requiresOperatorReview();
  }

  findingReview(): ContextPackageFindings {
    return ContextPackageFindings.from(this.state.findings);
  }

  budget(): ContextPackageBudget {
    return ContextPackageBudget.from(this.state.budget);
  }

  findingsSnapshot(): readonly ContextPackageFindingSnapshot[] {
    return this.findingReview().findings();
  }

  toSnapshot(): ContextPackageSnapshot {
    return cloneSnapshot({
      ...this.state,
      ...(this.state.findings ? { findings: this.findingsSnapshot() } : {}),
    });
  }

  private ensureLoadIsNew(loadId: string): void {
    if (this.hasLoad(loadId)) {
      throw new Error('Context package already contains this load.');
    }
  }

  private ensureLoadExists(loadId: string): void {
    if (!this.hasLoad(loadId)) {
      throw new Error('Context package load does not exist.');
    }
  }

  private ensureFindingIsNew(findingId: string): void {
    if (this.hasFinding(findingId)) {
      throw new Error('Context package already contains this finding.');
    }
  }

  private ensureReloadRequestIsNew(requestId: string): void {
    if (this.hasReloadRequest(requestId)) {
      throw new Error('Context package already contains this reload request.');
    }
  }

  private nextReloadPlan(loadRequest: ContextPackageReloadRequest): NonNullable<ContextPackageSnapshot['reloadPlan']> {
    const current = this.state.reloadPlan;

    return {
      requestIds: [...(current?.requestIds ?? []), loadRequest.id],
      includeRefCount: current?.includeRefCount ?? 0,
      excludeRefCount: current?.excludeRefCount ?? 0,
      requiresOperatorReview: Boolean(current?.requiresOperatorReview || loadRequest.requiresOperatorReview),
    };
  }

  private ensureReloadTargetIsKnown(loadRequest: ContextPackageReloadRequest): void {
    if (this.reloadRequestTargetsKnownMaterial(loadRequest)) return;

    throw new Error('Context reload request must target known material, finding, or continuation.');
  }

  private reloadRequestTargetsKnownMaterial(loadRequest: ContextPackageReloadRequest): boolean {
    if (this.reloadRequestTargetsContinuation(loadRequest)) return true;
    if (!loadRequest.itemRefId) return false;
    if (this.hasLoad(loadRequest.itemRefId)) return true;
    return this.hasFindingFor(loadRequest.itemRefId);
  }

  private reloadRequestTargetsContinuation(loadRequest: ContextPackageReloadRequest): boolean {
    return !loadRequest.itemRefId && this.hasContinuationLink();
  }

  private hasContinuationLink(): boolean {
    return this.state.continuation !== undefined;
  }

  private hasLoad(loadId: string): boolean {
    return this.state.loads.some(load => load.id === loadId);
  }

  private hasReloadRequest(requestId: string): boolean {
    return this.state.reloadPlan?.requestIds.includes(requestId) ?? false;
  }

  private hasFinding(findingId: string): boolean {
    return (this.state.findings ?? []).some(finding => finding.id === findingId);
  }

  private hasFindingFor(itemRefId: string): boolean {
    return (this.state.findings ?? []).some(finding => finding.itemRefId === itemRefId);
  }
}
