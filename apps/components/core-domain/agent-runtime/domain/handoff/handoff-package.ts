import type {
  ContinuationStateReuseReview,
  HandoffContextBuckets,
  HandoffContextRef,
  HandoffReloadPlan,
  SessionContinuationState,
} from './handoff-continuation.js';
import {
  HandoffContextRefCollection,
  type HandoffContinuationReview,
} from './handoff-continuation.js';
import {
  HandoffPackageReadiness,
  type HandoffPackageReadinessSnapshot,
} from './handoff-package-readiness.js';

export type HandoffPackageRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export type HandoffPackageStatus = 'ready' | 'blocked' | 'needs_context' | 'needs_approval';

export type HandoffPackageLoadStatus = 'planned' | 'loaded' | 'compacted' | 'skipped' | 'failed';

export type HandoffPackageLoadKind =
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

export type HandoffPackageLoadSource =
  | 'user_mention'
  | 'hydrator'
  | 'artifact'
  | 'session_store'
  | 'tool_runtime'
  | 'workflow';

export interface HandoffPackageContextRange {
  readonly startLine: number;
  readonly endLine: number;
  readonly truncated?: boolean;
}

export interface HandoffPackageLoadRef {
  readonly id: string;
  readonly kind: HandoffPackageLoadKind;
  readonly source: HandoffPackageLoadSource;
  readonly label: string;
  readonly path?: string;
  readonly reason: string;
  readonly budgetKind?: string;
  readonly digest?: string;
  readonly range?: HandoffPackageContextRange;
  readonly required: boolean;
  readonly propagateTo: string;
  readonly status: HandoffPackageLoadStatus;
}

export interface HandoffPackageSelectedCapabilities {
  readonly skills: readonly string[];
  readonly mcps: readonly string[];
  readonly assistantHooks: readonly string[];
  readonly runtimePolicyHooks: readonly string[];
  readonly tools: readonly string[];
}

export interface HandoffPackageTask {
  readonly requestRefId: string;
  readonly route: HandoffPackageRoute;
  readonly instruction: string;
  readonly outputKind: 'text' | 'structured' | 'workspace_edit_plan';
  readonly schemaName?: string;
}

export interface HandoffPackageDiagnosis {
  readonly currentUnderstanding?: string;
  readonly rejectedApproaches: readonly string[];
  readonly contextMines: readonly string[];
}

export interface HandoffPackageSummary {
  readonly status: HandoffPackageStatus;
  readonly changedFiles: readonly string[];
  readonly decisions: readonly string[];
  readonly blockers: readonly string[];
  readonly nextActions: readonly string[];
}

export interface HandoffPackagePlanningContextRef {
  readonly kind: string;
  readonly path?: string;
}

export class HandoffPackageContextStrategy {
  static fromHandoffSpec(strategy: string | undefined): string | undefined {
    if (strategy === 'full_mission') return 'mission_curated_context';
    return strategy;
  }

  static decisionFor(strategy: string | undefined): string | undefined {
    return strategy === 'full_mission'
      ? 'contextStrategy=full_mission->mission_curated_context'
      : undefined;
  }
}

export class HandoffPackagePlanningSummary {
  static compose(input: {
    readonly status: HandoffPackageStatus;
    readonly blockers: readonly string[];
    readonly route: HandoffPackageRoute;
    readonly primaryFlowId: string;
    readonly handoffContextStrategy?: string;
    readonly continuationStateId?: string;
    readonly reloadRequestIds: readonly string[];
    readonly continuationReview?: ContinuationStateReuseReview;
    readonly output: {
      readonly kind: HandoffPackageTask['outputKind'];
      readonly schemaName?: string;
    };
    readonly contextRefs?: readonly HandoffPackagePlanningContextRef[];
    readonly nextActions?: readonly string[];
  }): HandoffPackageSummary {
    const outputDecision = `output=${input.output.kind}${input.output.schemaName ? `:${input.output.schemaName}` : ''}`;
    return {
      status: input.status,
      changedFiles: HandoffPackagePlanningSummary.changedFiles(input.contextRefs ?? []),
      decisions: [
        `route=${input.route}`,
        `primaryFlow=${input.primaryFlowId}`,
        HandoffPackageContextStrategy.decisionFor(input.handoffContextStrategy),
        input.continuationStateId ? `continuation=${input.continuationStateId}` : undefined,
        ...input.reloadRequestIds.map(id => `reloadRequest=${id}`),
        input.continuationReview
          ? `stateMatch=${Math.round(input.continuationReview.score * 100)}%:${input.continuationReview.status}`
          : undefined,
        outputDecision,
      ].filter((item): item is string => Boolean(item)),
      blockers: [...input.blockers],
      nextActions: input.nextActions ?? [
        '수신 agent는 handoff package와 selected context refs를 먼저 검토합니다.',
      ],
    };
  }

  private static changedFiles(
    refs: readonly HandoffPackagePlanningContextRef[],
  ): readonly string[] {
    return refs
      .filter(ref => ref.kind === 'workspace_file')
      .map(ref => ref.path)
      .filter((path): path is string => Boolean(path));
  }
}

export interface HandoffPackagePlanSnapshot {
  readonly workflowDeclarationId: string;
  readonly continuationStateId?: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly trigger?: string;
  readonly contextStrategy?: string;
  readonly reviewGate?: string;
  readonly conflictRule?: string;
  readonly task: HandoffPackageTask;
  readonly initialLoad: readonly HandoffPackageLoadRef[];
  readonly context?: HandoffContextBuckets;
  readonly diagnosis?: HandoffPackageDiagnosis;
  readonly selectedCapabilities: HandoffPackageSelectedCapabilities;
  readonly summary: HandoffPackageSummary;
  readonly requiredBeforeStart: boolean;
  readonly revision?: SessionContinuationState['revision'];
  readonly reloadPlan?: HandoffReloadPlan;
}

export interface HandoffPackagePlanReviewSnapshot {
  readonly workflowDeclarationId: string;
  readonly status: HandoffPackageStatus;
  readonly readiness: HandoffPackageReadinessSnapshot;
  readonly requiresApproval: boolean;
}

export interface HandoffPackageCarryoverMaterialSnapshot {
  readonly status?: HandoffPackageStatus;
}

export interface HandoffPackagePlanManifestSnapshot {
  readonly handoffPackageId: string;
  readonly status: HandoffPackageStatus;
  readonly requiresApproval: boolean;
}

export class HandoffPackagePlanReview {
  private constructor(private readonly value: HandoffPackagePlanReviewSnapshot) {}

  static from(plan: HandoffPackagePlanSnapshot): HandoffPackagePlanReview {
    const readiness = HandoffPackageReadiness.from({
      status: plan.summary.status,
      blockers: plan.summary.blockers,
    });
    return new HandoffPackagePlanReview({
      workflowDeclarationId: plan.workflowDeclarationId,
      status: plan.summary.status,
      readiness: readiness.snapshot(),
      requiresApproval: readiness.requiresApproval(),
    });
  }

  static fromOptionalPlan(plan?: HandoffPackagePlanSnapshot): HandoffPackagePlanReview | undefined {
    return plan ? HandoffPackagePlanReview.from(plan) : undefined;
  }

  workflowDeclarationId(): string {
    return this.value.workflowDeclarationId;
  }

  status(): HandoffPackageStatus {
    return this.value.status;
  }

  readiness(): HandoffPackageReadiness {
    return HandoffPackageReadiness.from({
      status: this.value.readiness.status,
      blockers: this.value.readiness.blockers,
    });
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  carryoverMaterial(): HandoffPackageCarryoverMaterialSnapshot {
    return {
      status: this.status(),
    };
  }

  snapshot(): HandoffPackagePlanReviewSnapshot {
    return {
      workflowDeclarationId: this.value.workflowDeclarationId,
      status: this.value.status,
      readiness: {
        status: this.value.readiness.status,
        ready: this.value.readiness.ready,
        needsContext: this.value.readiness.needsContext,
        requiresApproval: this.value.readiness.requiresApproval,
        blockers: [...this.value.readiness.blockers],
      },
      requiresApproval: this.value.requiresApproval,
    };
  }
}

export class HandoffPackagePlanManifest {
  private constructor(private readonly value: HandoffPackagePlanManifestSnapshot) {}

  static from(plan: HandoffPackagePlanSnapshot): HandoffPackagePlanManifest {
    const review = HandoffPackagePlanReview.from(plan);
    return new HandoffPackagePlanManifest({
      handoffPackageId: review.workflowDeclarationId(),
      status: review.status(),
      requiresApproval: review.requiresApproval(),
    });
  }

  static fromOptionalPlan(
    plan?: HandoffPackagePlanSnapshot,
  ): HandoffPackagePlanManifest | undefined {
    return plan ? HandoffPackagePlanManifest.from(plan) : undefined;
  }

  handoffPackageId(): string {
    return this.value.handoffPackageId;
  }

  status(): HandoffPackageStatus {
    return this.value.status;
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  snapshot(): HandoffPackagePlanManifestSnapshot {
    return { ...this.value };
  }
}

export type HandoffArtifactKind =
  | 'file_digest'
  | 'workspace_edit_plan'
  | 'tool_result'
  | 'session_recall'
  | 'mission_doc'
  | 'agent_instruction';

export interface HandoffPackageSnapshot {
  readonly id: string;
  readonly workflowDeclarationId: string;
  readonly continuationStateId?: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly trigger?: string;
  readonly reviewGate?: string;
  readonly conflictRule?: string;
  readonly contextStrategy?: string;
  readonly status: HandoffPackageStatus;
  readonly task: HandoffPackageTask;
  readonly initialContextRefs: readonly {
    readonly id: string;
    readonly kind: HandoffPackageLoadKind;
    readonly label: string;
    readonly path?: string;
    readonly digest?: string;
    readonly range?: HandoffPackageContextRange;
    readonly required: boolean;
    readonly source: HandoffPackageLoadSource;
  }[];
  readonly artifactRefs: readonly {
    readonly kind: HandoffArtifactKind;
    readonly refId: string;
    readonly label: string;
    readonly digest?: string;
    readonly range?: HandoffPackageContextRange;
    readonly required: boolean;
  }[];
  readonly context?: HandoffContextBuckets;
  readonly diagnosis?: HandoffPackageDiagnosis;
  readonly selectedCapabilities: HandoffPackageSelectedCapabilities;
  readonly summary: {
    readonly status: HandoffPackageStatus;
    readonly files: readonly string[];
    readonly decisions: readonly string[];
    readonly blockers: readonly string[];
    readonly next: readonly string[];
  };
  readonly budget: {
    readonly expectedUsage?: Readonly<Record<string, number>>;
    readonly compactAtRatio: number;
  };
  readonly neverPropagate: readonly string[];
  readonly revision?: SessionContinuationState['revision'];
  readonly reloadPlan?: HandoffReloadPlan;
}

export interface HandoffPackageRefSnapshot {
  readonly id: string;
}

export class HandoffPackageRef {
  private constructor(private readonly value: HandoffPackageRefSnapshot) {}

  static from(input: HandoffPackageRefSnapshot): HandoffPackageRef {
    return new HandoffPackageRef({ id: input.id });
  }

  id(): string {
    return this.value.id;
  }

  snapshot(): HandoffPackageRefSnapshot {
    return { id: this.value.id };
  }
}

export interface HandoffPackageSummaryReviewSnapshot {
  readonly status: HandoffPackageStatus;
  readonly files: readonly string[];
  readonly fileCount: number;
  readonly decisions: readonly string[];
  readonly decisionCount: number;
  readonly blockers: readonly string[];
  readonly blockerCount: number;
  readonly nextActions: readonly string[];
  readonly nextActionCount: number;
}

export interface HandoffTransferMaterialSnapshot {
  readonly packageId: string;
  readonly workflowDeclarationId: string;
  readonly continuationStateId?: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly contextStrategy?: string;
  readonly task: HandoffPackageTask;
  readonly initialContextRefs: HandoffPackageSnapshot['initialContextRefs'];
  readonly initialContextRefCount: number;
  readonly artifactRefs: HandoffPackageSnapshot['artifactRefs'];
  readonly artifactRefCount: number;
  readonly selectedCapabilities: HandoffPackageSelectedCapabilities;
  readonly selectedToolCount: number;
  readonly runtimePolicyHookCount: number;
}

export interface HandoffPackageContinuationObservationSnapshot {
  readonly stateId: string;
  readonly status: HandoffPackageStatus;
  readonly reusableRefCount: number;
  readonly staleRefCount: number;
  readonly revision?: SessionContinuationState['revision'];
}

export interface HandoffPackageFilteredContextObservationSnapshot {
  readonly removedRefCount: number;
  readonly reasons: readonly string[];
}

export interface HandoffPackageRevisionObservationSnapshot {
  readonly stateId?: string;
  readonly version: number;
  readonly reason: string;
}

export interface HandoffPackageTransferObservationSnapshot {
  readonly packageId: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly status: HandoffPackageStatus;
  readonly route: HandoffPackageRoute;
  readonly initialContextRefCount: number;
  readonly continuation?: HandoffPackageContinuationObservationSnapshot;
  readonly filteredContext?: HandoffPackageFilteredContextObservationSnapshot;
  readonly revision?: HandoffPackageRevisionObservationSnapshot;
  readonly reloadPlan?: HandoffReloadPlan;
}

export type HandoffPackageStartReadinessDecision = 'allow' | 'block';

export interface HandoffPackageStartReadinessResult {
  readonly decision: HandoffPackageStartReadinessDecision;
  readonly reason: string;
  readonly traceLabels: readonly string[];
}

export class HandoffPackageStartPermission {
  private constructor(private readonly value: HandoffPackageStartReadinessResult) {}

  static allow(input: {
    readonly reason: string;
    readonly traceLabels: readonly string[];
  }): HandoffPackageStartPermission {
    return new HandoffPackageStartPermission({
      decision: 'allow',
      reason: input.reason,
      traceLabels: [...input.traceLabels],
    });
  }

  static block(input: {
    readonly reason: string;
    readonly traceLabels: readonly string[];
  }): HandoffPackageStartPermission {
    return new HandoffPackageStartPermission({
      decision: 'block',
      reason: input.reason,
      traceLabels: [...input.traceLabels],
    });
  }

  decision(): HandoffPackageStartReadinessDecision {
    return this.value.decision;
  }

  reason(): string {
    return this.value.reason;
  }

  traceLabels(): readonly string[] {
    return [...this.value.traceLabels];
  }

  allowed(): boolean {
    return this.value.decision === 'allow';
  }

  blocked(): boolean {
    return this.value.decision === 'block';
  }

  snapshot(): HandoffPackageStartReadinessResult {
    return {
      decision: this.value.decision,
      reason: this.value.reason,
      traceLabels: this.traceLabels(),
    };
  }
}

export class HandoffPackageSummaryReview {
  private constructor(private readonly value: HandoffPackageSummaryReviewSnapshot) {}

  static from(summary: HandoffPackageSnapshot['summary']): HandoffPackageSummaryReview {
    return new HandoffPackageSummaryReview({
      status: summary.status,
      files: [...summary.files],
      fileCount: summary.files.length,
      decisions: [...summary.decisions],
      decisionCount: summary.decisions.length,
      blockers: [...summary.blockers],
      blockerCount: summary.blockers.length,
      nextActions: [...summary.next],
      nextActionCount: summary.next.length,
    });
  }

  status(): HandoffPackageStatus {
    return this.value.status;
  }

  files(): readonly string[] {
    return [...this.value.files];
  }

  fileCount(): number {
    return this.value.fileCount;
  }

  decisions(): readonly string[] {
    return [...this.value.decisions];
  }

  decisionCount(): number {
    return this.value.decisionCount;
  }

  blockers(): readonly string[] {
    return [...this.value.blockers];
  }

  blockerCount(): number {
    return this.value.blockerCount;
  }

  nextActions(): readonly string[] {
    return [...this.value.nextActions];
  }

  nextActionCount(): number {
    return this.value.nextActionCount;
  }

  snapshot(): HandoffPackageSummaryReviewSnapshot {
    return {
      status: this.value.status,
      files: this.files(),
      fileCount: this.value.fileCount,
      decisions: this.decisions(),
      decisionCount: this.value.decisionCount,
      blockers: this.blockers(),
      blockerCount: this.value.blockerCount,
      nextActions: this.nextActions(),
      nextActionCount: this.value.nextActionCount,
    };
  }
}

export class HandoffTransferMaterial {
  private constructor(private readonly value: HandoffTransferMaterialSnapshot) {}

  static from(snapshot: HandoffPackageSnapshot): HandoffTransferMaterial {
    return new HandoffTransferMaterial({
      packageId: snapshot.id,
      workflowDeclarationId: snapshot.workflowDeclarationId,
      continuationStateId: snapshot.continuationStateId,
      fromAgentId: snapshot.fromAgentId,
      toAgentId: snapshot.toAgentId,
      contextStrategy: snapshot.contextStrategy,
      task: { ...snapshot.task },
      initialContextRefs: snapshot.initialContextRefs.map(ref => ({
        ...ref,
        range: ref.range ? { ...ref.range } : undefined,
      })),
      initialContextRefCount: snapshot.initialContextRefs.length,
      artifactRefs: snapshot.artifactRefs.map(ref => ({
        ...ref,
        range: ref.range ? { ...ref.range } : undefined,
      })),
      artifactRefCount: snapshot.artifactRefs.length,
      selectedCapabilities: {
        skills: [...snapshot.selectedCapabilities.skills],
        mcps: [...snapshot.selectedCapabilities.mcps],
        assistantHooks: [...snapshot.selectedCapabilities.assistantHooks],
        runtimePolicyHooks: [...snapshot.selectedCapabilities.runtimePolicyHooks],
        tools: [...snapshot.selectedCapabilities.tools],
      },
      selectedToolCount: snapshot.selectedCapabilities.tools.length,
      runtimePolicyHookCount: snapshot.selectedCapabilities.runtimePolicyHooks.length,
    });
  }

  packageId(): string {
    return this.value.packageId;
  }

  workflowDeclarationId(): string {
    return this.value.workflowDeclarationId;
  }

  continuationStateId(): string | undefined {
    return this.value.continuationStateId;
  }

  fromAgentId(): string | undefined {
    return this.value.fromAgentId;
  }

  toAgentId(): string | undefined {
    return this.value.toAgentId;
  }

  contextStrategy(): string | undefined {
    return this.value.contextStrategy;
  }

  task(): HandoffPackageTask {
    return { ...this.value.task };
  }

  initialContextRefs(): HandoffPackageSnapshot['initialContextRefs'] {
    return this.value.initialContextRefs.map(ref => ({
      ...ref,
      range: ref.range ? { ...ref.range } : undefined,
    }));
  }

  initialContextRefCount(): number {
    return this.value.initialContextRefCount;
  }

  artifactRefs(): HandoffPackageSnapshot['artifactRefs'] {
    return this.value.artifactRefs.map(ref => ({
      ...ref,
      range: ref.range ? { ...ref.range } : undefined,
    }));
  }

  artifactRefCount(): number {
    return this.value.artifactRefCount;
  }

  selectedCapabilities(): HandoffPackageSelectedCapabilities {
    return {
      skills: [...this.value.selectedCapabilities.skills],
      mcps: [...this.value.selectedCapabilities.mcps],
      assistantHooks: [...this.value.selectedCapabilities.assistantHooks],
      runtimePolicyHooks: [...this.value.selectedCapabilities.runtimePolicyHooks],
      tools: [...this.value.selectedCapabilities.tools],
    };
  }

  selectedToolCount(): number {
    return this.value.selectedToolCount;
  }

  runtimePolicyHookCount(): number {
    return this.value.runtimePolicyHookCount;
  }

  snapshot(): HandoffTransferMaterialSnapshot {
    return {
      packageId: this.value.packageId,
      workflowDeclarationId: this.value.workflowDeclarationId,
      continuationStateId: this.value.continuationStateId,
      fromAgentId: this.value.fromAgentId,
      toAgentId: this.value.toAgentId,
      contextStrategy: this.value.contextStrategy,
      task: this.task(),
      initialContextRefs: this.initialContextRefs(),
      initialContextRefCount: this.value.initialContextRefCount,
      artifactRefs: this.artifactRefs(),
      artifactRefCount: this.value.artifactRefCount,
      selectedCapabilities: this.selectedCapabilities(),
      selectedToolCount: this.value.selectedToolCount,
      runtimePolicyHookCount: this.value.runtimePolicyHookCount,
    };
  }
}

export class HandoffPackageTransferObservation {
  private constructor(private readonly value: HandoffPackageTransferObservationSnapshot) {}

  static from(snapshot: HandoffPackageSnapshot): HandoffPackageTransferObservation {
    return new HandoffPackageTransferObservation({
      packageId: snapshot.id,
      fromAgentId: snapshot.fromAgentId,
      toAgentId: snapshot.toAgentId,
      status: snapshot.status,
      route: snapshot.task.route,
      initialContextRefCount: snapshot.initialContextRefs.length,
      continuation: HandoffPackageTransferObservation.continuationFrom(snapshot),
      filteredContext: HandoffPackageTransferObservation.filteredContextFrom(snapshot),
      revision: HandoffPackageTransferObservation.revisionFrom(snapshot),
      reloadPlan: cloneReloadPlan(snapshot.reloadPlan),
    });
  }

  packageId(): string {
    return this.value.packageId;
  }

  fromAgentId(): string | undefined {
    return this.value.fromAgentId;
  }

  toAgentId(): string | undefined {
    return this.value.toAgentId;
  }

  status(): HandoffPackageStatus {
    return this.value.status;
  }

  route(): HandoffPackageRoute {
    return this.value.route;
  }

  initialContextRefCount(): number {
    return this.value.initialContextRefCount;
  }

  continuation(): HandoffPackageContinuationObservationSnapshot | undefined {
    return this.value.continuation
      ? {
          ...this.value.continuation,
          revision: cloneRevision(this.value.continuation.revision),
        }
      : undefined;
  }

  hasContinuation(): boolean {
    return Boolean(this.value.continuation);
  }

  filteredContext(): HandoffPackageFilteredContextObservationSnapshot | undefined {
    return this.value.filteredContext
      ? {
          removedRefCount: this.value.filteredContext.removedRefCount,
          reasons: [...this.value.filteredContext.reasons],
        }
      : undefined;
  }

  hasFilteredContext(): boolean {
    return Boolean(this.value.filteredContext && this.value.filteredContext.removedRefCount > 0);
  }

  revision(): HandoffPackageRevisionObservationSnapshot | undefined {
    return this.value.revision ? { ...this.value.revision } : undefined;
  }

  hasRevision(): boolean {
    return Boolean(this.value.revision);
  }

  reloadPlan(): HandoffReloadPlan | undefined {
    return cloneReloadPlan(this.value.reloadPlan);
  }

  reloadRequirement(): HandoffReloadRequirement {
    return HandoffReloadPlanPolicy.from(this.value.reloadPlan).requirement();
  }

  hasReloadRequests(): boolean {
    return this.reloadRequirement().hasReloadRequests();
  }

  snapshot(): HandoffPackageTransferObservationSnapshot {
    return {
      packageId: this.value.packageId,
      fromAgentId: this.value.fromAgentId,
      toAgentId: this.value.toAgentId,
      status: this.value.status,
      route: this.value.route,
      initialContextRefCount: this.value.initialContextRefCount,
      continuation: this.continuation(),
      filteredContext: this.filteredContext(),
      revision: this.revision(),
      reloadPlan: this.reloadPlan(),
    };
  }

  private static continuationFrom(
    snapshot: HandoffPackageSnapshot,
  ): HandoffPackageContinuationObservationSnapshot | undefined {
    if (!snapshot.continuationStateId) return undefined;
    return {
      stateId: snapshot.continuationStateId,
      status: snapshot.status,
      reusableRefCount: snapshot.context?.reusable.length ?? 0,
      staleRefCount: snapshot.context?.neverPropagate.length ?? 0,
      revision: cloneRevision(snapshot.revision),
    };
  }

  private static filteredContextFrom(
    snapshot: HandoffPackageSnapshot,
  ): HandoffPackageFilteredContextObservationSnapshot | undefined {
    const removed = snapshot.context?.neverPropagate ?? [];
    if (removed.length === 0) return undefined;
    return {
      removedRefCount: removed.length,
      reasons: removed.map(ref => `${ref.label}: ${ref.reason}`),
    };
  }

  private static revisionFrom(
    snapshot: HandoffPackageSnapshot,
  ): HandoffPackageRevisionObservationSnapshot | undefined {
    if (!snapshot.revision) return undefined;
    const lastRevisionChange = snapshot.revision.changes[snapshot.revision.changes.length - 1];
    return {
      stateId: snapshot.continuationStateId,
      version: snapshot.revision.version,
      reason: lastRevisionChange?.reason ?? 'current handoff revision loaded',
    };
  }
}

export interface HandoffPackageContextSeed {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly required?: boolean;
}

export interface HandoffPackageStartRequirementDispatchMaterial {
  readonly requiresHandoff: boolean;
}

export class HandoffPackageStartRequirement {
  private constructor(private readonly requiredValue: boolean) {}

  static fromRuntimeMaterial(input: {
    readonly handoff?: unknown;
  }): HandoffPackageStartRequirement {
    return new HandoffPackageStartRequirement(input.handoff !== undefined);
  }

  required(): boolean {
    return this.requiredValue;
  }

  optional(): boolean {
    return !this.requiredValue;
  }

  dispatchMaterial(): HandoffPackageStartRequirementDispatchMaterial {
    return {
      requiresHandoff: this.required(),
    };
  }
}

export class HandoffPackageStartReadiness {
  private constructor(
    private readonly requiresHandoff: boolean,
    private readonly material: HandoffTransferMaterial | undefined,
    private readonly summary: HandoffPackageSummaryReview | undefined,
  ) {}

  static from(input: {
    readonly requiresHandoff: boolean;
    readonly handoffPackage?: HandoffPackageSnapshot;
  }): HandoffPackageStartReadiness {
    const snapshot = input.handoffPackage ? clonePackageSnapshot(input.handoffPackage) : undefined;
    return new HandoffPackageStartReadiness(
      input.requiresHandoff,
      snapshot ? HandoffTransferMaterial.from(snapshot) : undefined,
      snapshot ? HandoffPackageSummaryReview.from(snapshot.summary) : undefined,
    );
  }

  permission(): HandoffPackageStartPermission {
    if (!this.requiresHandoff) {
      return HandoffPackageStartPermission.allow({
        reason: 'handoff가 필요하지 않은 단일 agent 실행입니다.',
        traceLabels: ['handoff:optional'],
      });
    }

    if (!this.material || !this.summary) {
      return HandoffPackageStartPermission.block({
        reason: 'handoff flow가 선택됐지만 수신 agent 초기 context package가 생성되지 않았습니다.',
        traceLabels: ['handoff:missing', 'context:required'],
      });
    }

    if (this.summary.status() === 'blocked' || this.summary.status() === 'needs_context') {
      return HandoffPackageStartPermission.block({
        reason: this.summary.blockers()[0] ?? `handoff package status=${this.summary.status()}`,
        traceLabels: [`handoff:${this.summary.status()}`, 'context:required'],
      });
    }

    if (this.material.initialContextRefCount() === 0) {
      return HandoffPackageStartPermission.block({
        reason: 'handoff package에 수신 agent가 처음 로드할 context ref가 없습니다.',
        traceLabels: ['handoff:empty_initial_context', 'context:required'],
      });
    }

    return HandoffPackageStartPermission.allow({
      reason: `handoff package ${this.material.packageId()}가 ${this.material.initialContextRefCount()}개 초기 context ref를 포함합니다.`,
      traceLabels: ['handoff:ready', `refs:${this.material.initialContextRefCount()}`],
    });
  }

  evaluate(): HandoffPackageStartReadinessResult {
    return this.permission().snapshot();
  }
}

export interface CompanionHandoffPackageInput {
  readonly packageId: string;
  readonly workflowDeclarationId: string;
  readonly requestRefId: string;
  readonly route: HandoffPackageRoute;
  readonly routeProducesWorkspaceEditPlan: boolean;
  readonly nodeId: string;
  readonly toAgentId?: string;
  readonly instruction: string;
  readonly role: string;
  readonly expectedOutput: string;
  readonly nodeSource: string;
  readonly allowedTools?: readonly string[];
  readonly selectedSkills?: readonly string[];
  readonly contextStrategy: string;
  readonly initialContext: readonly HandoffPackageContextSeed[];
}

function artifactKindForContext(kind: HandoffPackageLoadKind): HandoffArtifactKind {
  if (kind === 'workspace_file' || kind === 'workspace_directory' || kind === 'git_diff')
    return 'file_digest';
  if (kind === 'mission_doc') return 'mission_doc';
  if (kind === 'session_recall') return 'session_recall';
  if (kind === 'tool_result') return 'tool_result';
  if (kind === 'agent_instruction') return 'agent_instruction';
  return 'file_digest';
}

function handoffRefKindForLoad(kind: HandoffPackageLoadKind): HandoffContextRef['kind'] {
  if (
    kind === 'workspace_file' ||
    kind === 'workspace_directory' ||
    kind === 'workspace_context_file'
  )
    return 'workspace_file';
  if (kind === 'git_diff') return 'workspace_diff';
  if (kind === 'tool_result') return 'tool_result';
  if (kind === 'session_recall') return 'session_summary';
  if (kind === 'handoff') return 'handoff_document';
  if (kind === 'agent_instruction') return 'agent_instruction';
  return 'session_summary';
}

function contextLoadKindForSeed(kind: string): HandoffPackageLoadKind {
  if (kind === 'file') return 'workspace_file';
  if (kind === 'folder') return 'workspace_directory';
  if (kind === 'mission_doc') return 'mission_doc';
  if (kind === 'git_diff') return 'git_diff';
  if (kind === 'session_recall' || kind === 'sub_agent_run') return 'session_recall';
  if (kind === 'workspace_context_file') return 'workspace_context_file';
  if (kind === 'tool_result') return 'tool_result';
  return 'handoff';
}

function artifactKindForSeed(
  seed: HandoffPackageContextSeed,
  routeProducesWorkspaceEditPlan: boolean,
): HandoffArtifactKind {
  if (routeProducesWorkspaceEditPlan && seed.kind === 'sub_agent_run') return 'workspace_edit_plan';
  if (seed.kind === 'mission_doc') return 'mission_doc';
  if (seed.kind === 'session_recall' || seed.kind === 'sub_agent_run') return 'session_recall';
  if (seed.kind === 'tool_result') return 'tool_result';
  if (seed.kind === 'file' || seed.kind === 'folder' || seed.kind === 'workspace_context_file')
    return 'file_digest';
  return 'agent_instruction';
}

function outputKindForCompanion(
  input: CompanionHandoffPackageInput,
): HandoffPackageTask['outputKind'] {
  return input.routeProducesWorkspaceEditPlan ? 'workspace_edit_plan' : 'text';
}

function contextSourceForSeed(seed: HandoffPackageContextSeed): HandoffPackageLoadSource {
  return seed.kind === 'sub_agent_run' ? 'workflow' : 'user_mention';
}

function refMatchesId(ref: HandoffContextRef, id: string): boolean {
  return ref.id === id || ref.path === id || ref.label === id;
}

function loadMatchesId(item: HandoffPackageLoadRef, id: string): boolean {
  return item.id === id || item.path === id || item.label === id;
}

function cloneContextBuckets(
  context: HandoffContextBuckets | undefined,
): HandoffContextBuckets | undefined {
  if (!context) return undefined;
  return {
    initial: context.initial.map(ref => ({ ...ref })),
    private: context.private.map(ref => ({ ...ref })),
    reusable: context.reusable.map(ref => ({ ...ref })),
    synthesisOnly: context.synthesisOnly.map(ref => ({ ...ref })),
    neverPropagate: context.neverPropagate.map(ref => ({ ...ref })),
  };
}

function cloneRevision(
  revision: SessionContinuationState['revision'] | undefined,
): SessionContinuationState['revision'] | undefined {
  if (!revision) return undefined;
  return {
    ...revision,
    changes: revision.changes.map(change => ({
      ...change,
      changedFields: [...change.changedFields],
    })),
  };
}

function cloneReloadPlan(reloadPlan: HandoffReloadPlan | undefined): HandoffReloadPlan | undefined {
  if (!reloadPlan) return undefined;
  return {
    requestIds: [...reloadPlan.requestIds],
    includeRefIds: [...reloadPlan.includeRefIds],
    excludeRefIds: [...reloadPlan.excludeRefIds],
    requiredContextKinds: [...reloadPlan.requiredContextKinds],
    requiresOperatorReview: reloadPlan.requiresOperatorReview,
  };
}

function cloneLoad(load: HandoffPackageLoadRef): HandoffPackageLoadRef {
  return {
    ...load,
    range: load.range ? { ...load.range } : undefined,
  };
}

function clonePlan(plan: HandoffPackagePlanSnapshot): HandoffPackagePlanSnapshot {
  return {
    ...plan,
    task: { ...plan.task },
    initialLoad: plan.initialLoad.map(cloneLoad),
    context: cloneContextBuckets(plan.context),
    diagnosis: plan.diagnosis
      ? {
          currentUnderstanding: plan.diagnosis.currentUnderstanding,
          rejectedApproaches: [...plan.diagnosis.rejectedApproaches],
          contextMines: [...plan.diagnosis.contextMines],
        }
      : undefined,
    selectedCapabilities: {
      skills: [...plan.selectedCapabilities.skills],
      mcps: [...plan.selectedCapabilities.mcps],
      assistantHooks: [...plan.selectedCapabilities.assistantHooks],
      runtimePolicyHooks: [...plan.selectedCapabilities.runtimePolicyHooks],
      tools: [...plan.selectedCapabilities.tools],
    },
    summary: {
      status: plan.summary.status,
      changedFiles: [...plan.summary.changedFiles],
      decisions: [...plan.summary.decisions],
      blockers: [...plan.summary.blockers],
      nextActions: [...plan.summary.nextActions],
    },
    revision: cloneRevision(plan.revision),
    reloadPlan: cloneReloadPlan(plan.reloadPlan),
  };
}

function clonePackageSnapshot(snapshot: HandoffPackageSnapshot): HandoffPackageSnapshot {
  return {
    ...snapshot,
    task: { ...snapshot.task },
    initialContextRefs: snapshot.initialContextRefs.map(ref => ({
      ...ref,
      range: ref.range ? { ...ref.range } : undefined,
    })),
    artifactRefs: snapshot.artifactRefs.map(ref => ({
      ...ref,
      range: ref.range ? { ...ref.range } : undefined,
    })),
    context: cloneContextBuckets(snapshot.context),
    diagnosis: snapshot.diagnosis
      ? {
          currentUnderstanding: snapshot.diagnosis.currentUnderstanding,
          rejectedApproaches: [...snapshot.diagnosis.rejectedApproaches],
          contextMines: [...snapshot.diagnosis.contextMines],
        }
      : undefined,
    selectedCapabilities: {
      skills: [...snapshot.selectedCapabilities.skills],
      mcps: [...snapshot.selectedCapabilities.mcps],
      assistantHooks: [...snapshot.selectedCapabilities.assistantHooks],
      runtimePolicyHooks: [...snapshot.selectedCapabilities.runtimePolicyHooks],
      tools: [...snapshot.selectedCapabilities.tools],
    },
    summary: {
      status: snapshot.summary.status,
      files: [...snapshot.summary.files],
      decisions: [...snapshot.summary.decisions],
      blockers: [...snapshot.summary.blockers],
      next: [...snapshot.summary.next],
    },
    budget: {
      expectedUsage: snapshot.budget.expectedUsage
        ? { ...snapshot.budget.expectedUsage }
        : undefined,
      compactAtRatio: snapshot.budget.compactAtRatio,
    },
    neverPropagate: [...snapshot.neverPropagate],
    revision: cloneRevision(snapshot.revision),
    reloadPlan: cloneReloadPlan(snapshot.reloadPlan),
  };
}

export class HandoffContextLoadItem {
  private constructor(private readonly item: HandoffPackageLoadRef) {}

  static from(item: HandoffPackageLoadRef): HandoffContextLoadItem {
    return new HandoffContextLoadItem(cloneLoad(item));
  }

  role(): HandoffContextLoadRole {
    return HandoffContextLoadRole.fromLoad(this.item);
  }

  isInitialContext(): boolean {
    return this.role().isInitialContext();
  }

  matches(id: string): boolean {
    return loadMatchesId(this.item, id);
  }

  toHandoffContextRef(): HandoffContextRef {
    return {
      id: this.item.id,
      kind: handoffRefKindForLoad(this.item.kind),
      label: this.item.label,
      source:
        this.item.source === 'session_store'
          ? 'session_store'
          : this.item.source === 'tool_runtime'
            ? 'tool_runtime'
            : this.item.source === 'artifact'
              ? 'artifact'
              : this.item.source === 'user_mention'
                ? 'user'
                : 'runtime_trace',
      path: this.item.path,
      digest: this.item.digest,
      freshness: this.item.status === 'failed' ? 'possibly_stale' : 'fresh',
      propagation: this.item.required ? 'initial' : 'reusable',
      reason: this.item.reason,
    };
  }

  toSnapshot(): HandoffPackageLoadRef {
    return cloneLoad(this.item);
  }
}

export interface HandoffContextLoadRoleSnapshot {
  readonly kind: HandoffPackageLoadKind;
  readonly initialContext: boolean;
}

export class HandoffContextLoadRole {
  private constructor(private readonly value: HandoffContextLoadRoleSnapshot) {}

  static fromLoad(load: HandoffPackageLoadRef): HandoffContextLoadRole {
    return new HandoffContextLoadRole({
      kind: load.kind,
      initialContext:
        load.kind === 'agent_instruction' ||
        load.kind === 'workspace_file' ||
        load.kind === 'workspace_directory' ||
        load.kind === 'mission_doc' ||
        load.kind === 'session_recall',
    });
  }

  isInitialContext(): boolean {
    return this.value.initialContext;
  }

  snapshot(): HandoffContextLoadRoleSnapshot {
    return { ...this.value };
  }
}

export interface HandoffContextLoadPresenceSnapshot {
  readonly hasExplicitHandoffContext: boolean;
  readonly initialContextRefCount: number;
}

export class HandoffContextLoadPresence {
  private constructor(private readonly value: HandoffContextLoadPresenceSnapshot) {}

  static from(items: readonly HandoffPackageLoadRef[]): HandoffContextLoadPresence {
    const initialContextRefCount = items.filter(item =>
      HandoffContextLoadRole.fromLoad(item).isInitialContext(),
    ).length;
    return new HandoffContextLoadPresence({
      hasExplicitHandoffContext: initialContextRefCount > 0,
      initialContextRefCount,
    });
  }

  hasExplicitHandoffContext(): boolean {
    return this.value.hasExplicitHandoffContext;
  }

  initialContextRefCount(): number {
    return this.value.initialContextRefCount;
  }

  snapshot(): HandoffContextLoadPresenceSnapshot {
    return { ...this.value };
  }
}

export class HandoffContextLoadSet {
  private constructor(private readonly items: readonly HandoffPackageLoadRef[]) {}

  static from(items: readonly HandoffPackageLoadRef[]): HandoffContextLoadSet {
    return new HandoffContextLoadSet(items.map(cloneLoad));
  }

  initialLoad(): readonly HandoffPackageLoadRef[] {
    return this.items
      .map(item => HandoffContextLoadItem.from(item))
      .filter(item => item.isInitialContext())
      .map(item => item.toSnapshot());
  }

  initialLoadWithReloadIncludes(includeIds: readonly string[]): readonly HandoffPackageLoadRef[] {
    const initial = this.initialLoad();
    const existingIds = new Set(initial.map(item => item.id));
    const included = this.items.filter(
      item =>
        !existingIds.has(item.id) &&
        includeIds.some(id => HandoffContextLoadItem.from(item).matches(id)),
    );
    return [...initial, ...included.map(cloneLoad)];
  }

  toHandoffContextRefs(): readonly HandoffContextRef[] {
    return this.items
      .filter(item => item.kind !== 'workspace_root')
      .map(item => HandoffContextLoadItem.from(item).toHandoffContextRef());
  }

  presence(): HandoffContextLoadPresence {
    return HandoffContextLoadPresence.from(this.items);
  }

  hasExplicitHandoffContext(): boolean {
    return this.presence().hasExplicitHandoffContext();
  }
}

export class HandoffReloadPlanPolicy {
  private constructor(private readonly reloadPlan?: HandoffReloadPlan) {}

  static from(reloadPlan: HandoffReloadPlan | undefined): HandoffReloadPlanPolicy {
    return new HandoffReloadPlanPolicy(reloadPlan);
  }

  requirement(): HandoffReloadRequirement {
    return HandoffReloadRequirement.from({
      includeIds: this.reloadPlan?.includeRefIds ?? [],
      excludeIds: this.reloadPlan?.excludeRefIds ?? [],
      requestIds: this.reloadPlan?.requestIds ?? [],
      requiredContextKinds: this.reloadPlan?.requiredContextKinds ?? [],
      requiresOperatorReview: Boolean(this.reloadPlan?.requiresOperatorReview),
    });
  }

  includeIds(): readonly string[] {
    return this.requirement().includeIds();
  }

  excludeIds(): readonly string[] {
    return this.requirement().excludeIds();
  }

  requiresOperatorReview(): boolean {
    return this.requirement().requiresOperatorReview();
  }

  requiredContextKinds(): readonly HandoffContextRef['kind'][] {
    return this.requirement().requiredContextKinds();
  }

  requestIds(): readonly string[] {
    return this.requirement().requestIds();
  }

  applyToRefs(refs: readonly HandoffContextRef[]): readonly HandoffContextRef[] {
    return [...refs.map(ref => this.applyToRef(ref)), ...this.syntheticRefs(refs)];
  }

  missingRequiredKinds(refs: readonly HandoffContextRef[]): readonly HandoffContextRef['kind'][] {
    const kinds = new Set(refs.filter(ref => ref.propagation !== 'never').map(ref => ref.kind));
    return this.requiredContextKinds().filter(kind => !kinds.has(kind));
  }

  private applyToRef(ref: HandoffContextRef): HandoffContextRef {
    if (this.excludeIds().some(id => refMatchesId(ref, id))) {
      return {
        ...ref,
        freshness: 'stale',
        propagation: 'never',
        reason: `${ref.reason} · excluded by handoff reload plan`,
      };
    }
    if (this.includeIds().some(id => refMatchesId(ref, id))) {
      return {
        ...ref,
        propagation:
          ref.propagation === 'never'
            ? 'reusable'
            : ref.propagation === 'private'
              ? 'reusable'
              : ref.propagation,
        reason: `${ref.reason} · included by handoff reload plan`,
      };
    }
    return { ...ref };
  }

  private syntheticRefs(existingRefs: readonly HandoffContextRef[]): readonly HandoffContextRef[] {
    const missingInclude = this.includeIds().filter(
      id => !existingRefs.some(ref => refMatchesId(ref, id)),
    );
    const missingExclude = this.excludeIds().filter(
      id => !existingRefs.some(ref => refMatchesId(ref, id)),
    );
    return [
      ...missingInclude.map(
        (id): HandoffContextRef => ({
          id: `reload-include-${id}`,
          kind: 'runtime_trace',
          label: id,
          source: 'quality_observer',
          freshness: 'possibly_stale',
          propagation: 'reusable',
          reason: 'Reload request asked to include this ref if available.',
        }),
      ),
      ...missingExclude.map(
        (id): HandoffContextRef => ({
          id: `reload-exclude-${id}`,
          kind: 'handoff_document',
          label: id,
          source: 'quality_observer',
          freshness: 'stale',
          propagation: 'never',
          reason: 'Reload request asked to exclude this stale ref.',
        }),
      ),
    ];
  }
}

export interface HandoffReloadRequirementSnapshot {
  readonly includeIds: readonly string[];
  readonly excludeIds: readonly string[];
  readonly requestIds: readonly string[];
  readonly requiredContextKinds: readonly HandoffContextRef['kind'][];
  readonly requiresOperatorReview: boolean;
  readonly hasReloadRequests: boolean;
}

export interface HandoffPackageSufficiencySnapshot {
  readonly status: HandoffPackageStatus;
  readonly blockers: readonly string[];
}

export class HandoffReloadRequirement {
  private constructor(private readonly value: HandoffReloadRequirementSnapshot) {}

  static from(input: {
    readonly includeIds: readonly string[];
    readonly excludeIds: readonly string[];
    readonly requestIds: readonly string[];
    readonly requiredContextKinds: readonly HandoffContextRef['kind'][];
    readonly requiresOperatorReview: boolean;
  }): HandoffReloadRequirement {
    return new HandoffReloadRequirement({
      includeIds: [...input.includeIds],
      excludeIds: [...input.excludeIds],
      requestIds: [...input.requestIds],
      requiredContextKinds: [...input.requiredContextKinds],
      requiresOperatorReview: input.requiresOperatorReview,
      hasReloadRequests:
        input.includeIds.length > 0 ||
        input.excludeIds.length > 0 ||
        input.requestIds.length > 0 ||
        input.requiredContextKinds.length > 0 ||
        input.requiresOperatorReview,
    });
  }

  includeIds(): readonly string[] {
    return [...this.value.includeIds];
  }

  excludeIds(): readonly string[] {
    return [...this.value.excludeIds];
  }

  requestIds(): readonly string[] {
    return [...this.value.requestIds];
  }

  requiredContextKinds(): readonly HandoffContextRef['kind'][] {
    return [...this.value.requiredContextKinds];
  }

  requiresOperatorReview(): boolean {
    return this.value.requiresOperatorReview;
  }

  hasReloadRequests(): boolean {
    return this.value.hasReloadRequests;
  }

  snapshot(): HandoffReloadRequirementSnapshot {
    return {
      ...this.value,
      includeIds: [...this.value.includeIds],
      excludeIds: [...this.value.excludeIds],
      requestIds: [...this.value.requestIds],
      requiredContextKinds: [...this.value.requiredContextKinds],
    };
  }
}

export class HandoffPackageSufficiency {
  private constructor(
    private readonly statusValue: HandoffPackageStatus,
    private readonly blockerValues: readonly string[],
  ) {}

  static evaluate(input: {
    readonly loads: HandoffContextLoadSet;
    readonly continuationReview?: ContinuationStateReuseReview;
    readonly reloadPlan: HandoffReloadPlanPolicy;
    readonly missingReloadKinds: readonly HandoffContextRef['kind'][];
  }): HandoffPackageSufficiency {
    const reloadRequirement = input.reloadPlan.requirement();
    const status = HandoffPackageSufficiency.statusFor(input);
    const blockers = [
      ...(status === 'ready' ? [] : ['handoff package에 전달할 명시 context가 부족합니다.']),
      ...(input.continuationReview?.blockers.map(blocker => blocker.summary) ?? []),
      ...input.missingReloadKinds.map(
        kind => `reload request에 필요한 context kind가 부족합니다: ${kind}`,
      ),
      ...(reloadRequirement.requiresOperatorReview()
        ? ['handoff reload request가 operator review를 요구합니다.']
        : []),
    ];
    return new HandoffPackageSufficiency(status, blockers);
  }

  get status(): HandoffPackageStatus {
    return this.statusValue;
  }

  get blockers(): readonly string[] {
    return [...this.blockerValues];
  }

  readiness(): HandoffPackageReadiness {
    return HandoffPackageReadiness.from({
      status: this.statusValue,
      blockers: this.blockerValues,
    });
  }

  snapshot(): HandoffPackageSufficiencySnapshot {
    return {
      status: this.statusValue,
      blockers: [...this.blockerValues],
    };
  }

  private static statusFor(input: {
    readonly loads: HandoffContextLoadSet;
    readonly continuationReview?: ContinuationStateReuseReview;
    readonly reloadPlan: HandoffReloadPlanPolicy;
    readonly missingReloadKinds: readonly HandoffContextRef['kind'][];
  }): HandoffPackageStatus {
    if (input.reloadPlan.requirement().requiresOperatorReview()) return 'needs_approval';
    if (input.missingReloadKinds.length) return 'needs_context';
    if (input.continuationReview?.blockers.length) return 'needs_context';
    return input.loads.presence().hasExplicitHandoffContext() ? 'ready' : 'needs_context';
  }
}

export interface HandoffPackagePlanningFilteredRefs {
  readonly reused: readonly HandoffContextRef[];
  readonly stale: readonly HandoffContextRef[];
  readonly rejected: readonly HandoffContextRef[];
}

export interface HandoffPackagePlanningBudgetSummary {
  readonly initialContextRefCount: number;
  readonly reusableContextRefCount: number;
  readonly staleContextRefCount: number;
  readonly rejectedContextRefCount: number;
}

export interface HandoffPackagePlanningMaterialSnapshot {
  readonly loadedRefs: readonly HandoffContextRef[];
  readonly reloadRefs: readonly HandoffContextRef[];
  readonly missingReloadKinds: readonly HandoffContextRef['kind'][];
  readonly filteredRefs: HandoffPackagePlanningFilteredRefs;
  readonly budgetSummary: HandoffPackagePlanningBudgetSummary;
}

export interface HandoffPackagePlanningResultSnapshot {
  readonly continuationReview?: ContinuationStateReuseReview;
  readonly filteredRefs: HandoffPackagePlanningFilteredRefs;
  readonly sufficiency: HandoffPackageSufficiencySnapshot;
  readonly budgetSummary: HandoffPackagePlanningBudgetSummary;
}

export interface HandoffPlanningOutcomeSnapshot extends HandoffPackagePlanningResultSnapshot {
  readonly plan?: HandoffPackagePlanSnapshot;
}

export interface HandoffPlanningSessionInput {
  readonly flow?: HandoffPackagePlanOpenInput;
}

export interface HandoffMaterializationSnapshot {
  readonly package?: HandoffPackageSnapshot;
}

export class HandoffPackagePlanningResult {
  private constructor(private readonly value: HandoffPackagePlanningResultSnapshot) {}

  static empty(): HandoffPackagePlanningResult {
    return new HandoffPackagePlanningResult({
      filteredRefs: {
        reused: [],
        stale: [],
        rejected: [],
      },
      sufficiency: {
        status: 'ready',
        blockers: [],
      },
      budgetSummary: {
        initialContextRefCount: 0,
        reusableContextRefCount: 0,
        staleContextRefCount: 0,
        rejectedContextRefCount: 0,
      },
    });
  }

  static from(material: HandoffPackagePlanningMaterial): HandoffPackagePlanningResult {
    return new HandoffPackagePlanningResult({
      continuationReview: cloneContinuationReviewForPlanning(material.continuationReview()),
      filteredRefs: cloneFilteredRefsForPlanning(material.filteredRefs()),
      sufficiency: material.sufficiency().snapshot(),
      budgetSummary: { ...material.budgetSummary() },
    });
  }

  static fromSnapshot(
    snapshot: HandoffPackagePlanningResultSnapshot,
  ): HandoffPackagePlanningResult {
    return new HandoffPackagePlanningResult({
      continuationReview: cloneContinuationReviewForPlanning(snapshot.continuationReview),
      filteredRefs: cloneFilteredRefsForPlanning(snapshot.filteredRefs),
      sufficiency: {
        status: snapshot.sufficiency.status,
        blockers: [...snapshot.sufficiency.blockers],
      },
      budgetSummary: { ...snapshot.budgetSummary },
    });
  }

  continuationReview(): ContinuationStateReuseReview | undefined {
    return cloneContinuationReviewForPlanning(this.value.continuationReview);
  }

  filteredRefs(): HandoffPackagePlanningFilteredRefs {
    return cloneFilteredRefsForPlanning(this.value.filteredRefs);
  }

  sufficiency(): HandoffPackageSufficiencySnapshot {
    return {
      status: this.value.sufficiency.status,
      blockers: [...this.value.sufficiency.blockers],
    };
  }

  budgetSummary(): HandoffPackagePlanningBudgetSummary {
    return { ...this.value.budgetSummary };
  }

  snapshot(): HandoffPackagePlanningResultSnapshot {
    return {
      continuationReview: this.continuationReview(),
      filteredRefs: this.filteredRefs(),
      sufficiency: this.sufficiency(),
      budgetSummary: this.budgetSummary(),
    };
  }
}

export class HandoffPlanningOutcome {
  private constructor(
    private readonly resultValue: HandoffPackagePlanningResult,
    private readonly planValue?: HandoffPackagePlan,
  ) {}

  static empty(): HandoffPlanningOutcome {
    return new HandoffPlanningOutcome(HandoffPackagePlanningResult.empty());
  }

  static from(input: {
    readonly plan: HandoffPackagePlan;
    readonly result: HandoffPackagePlanningResult;
  }): HandoffPlanningOutcome {
    return new HandoffPlanningOutcome(
      HandoffPackagePlanningResult.fromSnapshot(input.result.snapshot()),
      HandoffPackagePlan.fromSnapshot(input.plan.toSnapshot()),
    );
  }

  static fromSnapshot(snapshot: HandoffPlanningOutcomeSnapshot): HandoffPlanningOutcome {
    return new HandoffPlanningOutcome(
      HandoffPackagePlanningResult.fromSnapshot(snapshot),
      snapshot.plan ? HandoffPackagePlan.fromSnapshot(snapshot.plan) : undefined,
    );
  }

  hasPlan(): boolean {
    return this.planValue !== undefined;
  }

  plan(): HandoffPackagePlanSnapshot | undefined {
    return this.planValue?.toSnapshot();
  }

  continuationReview(): ContinuationStateReuseReview | undefined {
    return this.resultValue.continuationReview();
  }

  filteredRefs(): HandoffPackagePlanningFilteredRefs {
    return this.resultValue.filteredRefs();
  }

  sufficiency(): HandoffPackageSufficiencySnapshot {
    return this.resultValue.sufficiency();
  }

  budgetSummary(): HandoffPackagePlanningBudgetSummary {
    return this.resultValue.budgetSummary();
  }

  snapshot(): HandoffPlanningOutcomeSnapshot {
    return {
      plan: this.plan(),
      continuationReview: this.continuationReview(),
      filteredRefs: this.filteredRefs(),
      sufficiency: this.sufficiency(),
      budgetSummary: this.budgetSummary(),
    };
  }
}

export class HandoffPlanningSession {
  private constructor(private readonly outcomeValue: HandoffPlanningOutcome) {}

  static fromOptionalFlow(input: HandoffPlanningSessionInput): HandoffPlanningSession {
    if (!input.flow) {
      return new HandoffPlanningSession(HandoffPlanningOutcome.empty());
    }

    const plan = HandoffPackagePlan.open(input.flow);
    return new HandoffPlanningSession(
      HandoffPlanningOutcome.from({
        plan,
        result: input.flow.material.planningResult(),
      }),
    );
  }

  outcome(): HandoffPlanningOutcome {
    return HandoffPlanningOutcome.fromSnapshot(this.outcomeValue.snapshot());
  }
}

export class HandoffMaterialization {
  private constructor(private readonly snapshotValue: HandoffMaterializationSnapshot) {}

  static fromOptionalPlan(input: {
    readonly plan?: HandoffPackagePlanSnapshot;
    readonly assemblyPlanId: string;
    readonly budgetExpectedUsage?: Readonly<Record<string, number>>;
    readonly compactAtRatio?: number;
  }): HandoffMaterialization {
    if (!input.plan) {
      return new HandoffMaterialization({});
    }

    const plan = HandoffPackagePlan.fromSnapshot(input.plan);
    const packageRef = plan.materializationRef({
      assemblyPlanId: input.assemblyPlanId,
    });
    return new HandoffMaterialization({
      package: plan.materialize({
        packageId: packageRef.id(),
        budgetExpectedUsage: input.budgetExpectedUsage,
        compactAtRatio: input.compactAtRatio,
      }),
    });
  }

  hasPackage(): boolean {
    return this.snapshotValue.package !== undefined;
  }

  package(): HandoffPackageSnapshot | undefined {
    return this.snapshotValue.package
      ? clonePackageSnapshot(this.snapshotValue.package)
      : undefined;
  }

  snapshot(): HandoffMaterializationSnapshot {
    return {
      package: this.package(),
    };
  }
}

export class HandoffPackagePlanningMaterial {
  private constructor(
    private readonly loadsValue: HandoffContextLoadSet,
    private readonly continuationReviewValue: HandoffContinuationReview,
    private readonly reloadPlanValue: HandoffReloadPlanPolicy,
    private readonly loadedRefValues: readonly HandoffContextRef[],
    private readonly reloadRefValues: readonly HandoffContextRef[],
    private readonly missingReloadKindValues: readonly HandoffContextRef['kind'][],
  ) {}

  static from(input: {
    readonly loads: HandoffContextLoadSet;
    readonly continuationReview: HandoffContinuationReview;
    readonly reloadPlan: HandoffReloadPlanPolicy;
  }): HandoffPackagePlanningMaterial {
    const continuationReview = input.continuationReview.review;
    const loadedRefs = [
      ...input.loads.toHandoffContextRefs(),
      ...input.continuationReview.refs,
      ...(continuationReview?.rejectedRefs ?? []),
    ];
    const reloadRefs = input.reloadPlan.applyToRefs(loadedRefs);
    const missingReloadKinds = input.reloadPlan.missingRequiredKinds(reloadRefs);

    return new HandoffPackagePlanningMaterial(
      input.loads,
      input.continuationReview,
      input.reloadPlan,
      loadedRefs.map(cloneContextRefForPlanning),
      reloadRefs.map(cloneContextRefForPlanning),
      [...missingReloadKinds],
    );
  }

  loadedRefs(): readonly HandoffContextRef[] {
    return this.loadedRefValues.map(cloneContextRefForPlanning);
  }

  reloadRefs(): readonly HandoffContextRef[] {
    return this.reloadRefValues.map(cloneContextRefForPlanning);
  }

  missingReloadKinds(): readonly HandoffContextRef['kind'][] {
    return [...this.missingReloadKindValues];
  }

  initialLoad(): readonly HandoffPackageLoadRef[] {
    return this.loadsValue.initialLoadWithReloadIncludes(this.reloadPlanValue.includeIds());
  }

  contextBuckets(): HandoffContextBuckets {
    return HandoffContextRefCollection.from(this.reloadRefValues).bucket();
  }

  diagnosis(): HandoffPackageDiagnosis | undefined {
    return this.continuationReviewValue.diagnosis({
      excludedRefIds: this.reloadPlanValue.excludeIds(),
    });
  }

  continuationReview(): ContinuationStateReuseReview | undefined {
    return this.continuationReviewValue.review;
  }

  nextActions(): readonly string[] | undefined {
    return this.continuationReviewValue.nextActions();
  }

  reloadRequestIds(): readonly string[] {
    return this.reloadPlanValue.requestIds();
  }

  sufficiency(): HandoffPackageSufficiency {
    return HandoffPackageSufficiency.evaluate({
      loads: this.loadsValue,
      continuationReview: this.continuationReview(),
      reloadPlan: this.reloadPlanValue,
      missingReloadKinds: this.missingReloadKinds(),
    });
  }

  readiness(): HandoffPackageReadiness {
    return this.sufficiency().readiness();
  }

  filteredRefs(): HandoffPackagePlanningFilteredRefs {
    const review = this.continuationReview();
    return {
      reused: review?.reusedRefs.map(cloneContextRefForPlanning) ?? [],
      stale: review?.staleRefs.map(cloneContextRefForPlanning) ?? [],
      rejected: review?.rejectedRefs.map(cloneContextRefForPlanning) ?? [],
    };
  }

  budgetSummary(): HandoffPackagePlanningBudgetSummary {
    const filteredRefs = this.filteredRefs();
    return {
      initialContextRefCount: this.initialLoad().length,
      reusableContextRefCount: filteredRefs.reused.length,
      staleContextRefCount: filteredRefs.stale.length,
      rejectedContextRefCount: filteredRefs.rejected.length,
    };
  }

  planningResult(): HandoffPackagePlanningResult {
    return HandoffPackagePlanningResult.from(this);
  }

  snapshot(): HandoffPackagePlanningMaterialSnapshot {
    return {
      loadedRefs: this.loadedRefs(),
      reloadRefs: this.reloadRefs(),
      missingReloadKinds: this.missingReloadKinds(),
      filteredRefs: this.filteredRefs(),
      budgetSummary: this.budgetSummary(),
    };
  }
}

function cloneContextRefForPlanning(ref: HandoffContextRef): HandoffContextRef {
  return { ...ref };
}

function cloneContinuationReviewForPlanning(
  review: ContinuationStateReuseReview | undefined,
): ContinuationStateReuseReview | undefined {
  if (!review) return undefined;
  return {
    status: review.status,
    score: review.score,
    reusedRefs: review.reusedRefs.map(cloneContextRefForPlanning),
    staleRefs: review.staleRefs.map(cloneContextRefForPlanning),
    rejectedRefs: review.rejectedRefs.map(cloneContextRefForPlanning),
    blockers: review.blockers.map(blocker => ({ ...blocker })),
    reasons: [...review.reasons],
  };
}

function cloneFilteredRefsForPlanning(
  refs: HandoffPackagePlanningFilteredRefs,
): HandoffPackagePlanningFilteredRefs {
  return {
    reused: refs.reused.map(cloneContextRefForPlanning),
    stale: refs.stale.map(cloneContextRefForPlanning),
    rejected: refs.rejected.map(cloneContextRefForPlanning),
  };
}

export interface HandoffPackagePlanOpenInput {
  readonly workflowDeclarationId: string;
  readonly continuationStateId?: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly trigger?: string;
  readonly handoffContextStrategy?: string;
  readonly task: HandoffPackageTask;
  readonly primaryFlowId: string;
  readonly material: HandoffPackagePlanningMaterial;
  readonly selectedCapabilities: HandoffPackageSelectedCapabilities;
  readonly contextRefs?: readonly HandoffPackagePlanningContextRef[];
  readonly revision?: SessionContinuationState['revision'];
  readonly reloadPlan?: HandoffReloadPlan;
}

export class HandoffPackagePlan {
  private constructor(private readonly snapshot: HandoffPackagePlanSnapshot) {}

  static open(input: HandoffPackagePlanOpenInput): HandoffPackagePlan {
    const readiness = input.material.readiness();
    return HandoffPackagePlan.fromSnapshot({
      workflowDeclarationId: input.workflowDeclarationId,
      continuationStateId: input.continuationStateId,
      fromAgentId: input.fromAgentId,
      toAgentId: input.toAgentId,
      trigger: input.trigger,
      contextStrategy: HandoffPackageContextStrategy.fromHandoffSpec(input.handoffContextStrategy),
      reviewGate: undefined,
      conflictRule: undefined,
      task: { ...input.task },
      initialLoad: input.material.initialLoad(),
      context: input.material.contextBuckets(),
      diagnosis: input.material.diagnosis(),
      selectedCapabilities: {
        skills: [...input.selectedCapabilities.skills],
        mcps: [...input.selectedCapabilities.mcps],
        assistantHooks: [...input.selectedCapabilities.assistantHooks],
        runtimePolicyHooks: [...input.selectedCapabilities.runtimePolicyHooks],
        tools: [...input.selectedCapabilities.tools],
      },
      summary: HandoffPackagePlanningSummary.compose({
        status: readiness.status(),
        blockers: readiness.blockers(),
        route: input.task.route,
        primaryFlowId: input.primaryFlowId,
        handoffContextStrategy: input.handoffContextStrategy,
        continuationStateId: input.continuationStateId,
        reloadRequestIds: input.material.reloadRequestIds(),
        continuationReview: input.material.continuationReview(),
        output: {
          kind: input.task.outputKind,
          schemaName: input.task.schemaName,
        },
        contextRefs: input.contextRefs,
        nextActions: input.material.nextActions(),
      }),
      requiredBeforeStart: true,
      revision: cloneRevision(input.revision),
      reloadPlan: cloneReloadPlan(input.reloadPlan),
    });
  }

  static fromSnapshot(snapshot: HandoffPackagePlanSnapshot): HandoffPackagePlan {
    return new HandoffPackagePlan(clonePlan(snapshot));
  }

  status(): HandoffPackageStatus {
    return this.planReview().status();
  }

  readiness(): HandoffPackageReadiness {
    return this.planReview().readiness();
  }

  planReview(): HandoffPackagePlanReview {
    return HandoffPackagePlanReview.from(this.snapshot);
  }

  manifest(): HandoffPackagePlanManifest {
    return HandoffPackagePlanManifest.from(this.snapshot);
  }

  selectedContext(): HandoffContextBuckets {
    return (
      cloneContextBuckets(this.snapshot.context) ?? HandoffContextRefCollection.from([]).bucket()
    );
  }

  materializationRef(input: { readonly assemblyPlanId: string }): HandoffPackageRef {
    return HandoffPackageRef.from({
      id: `handoff-${input.assemblyPlanId}-${this.snapshot.workflowDeclarationId}`,
    });
  }

  materialize(input: {
    readonly packageId: string;
    readonly budgetExpectedUsage?: Readonly<Record<string, number>>;
    readonly compactAtRatio?: number;
  }): HandoffPackageSnapshot {
    const initialContextRefs = this.snapshot.initialLoad.map(item => ({
      id: item.id,
      kind: item.kind,
      label: item.label,
      path: item.path,
      digest: item.digest,
      range: item.range ? { ...item.range } : undefined,
      required: item.required,
      source: item.source,
    }));
    return {
      id: input.packageId,
      workflowDeclarationId: this.snapshot.workflowDeclarationId,
      continuationStateId: this.snapshot.continuationStateId,
      fromAgentId: this.snapshot.fromAgentId,
      toAgentId: this.snapshot.toAgentId,
      trigger: this.snapshot.trigger,
      reviewGate: this.snapshot.reviewGate,
      conflictRule: this.snapshot.conflictRule,
      contextStrategy: this.snapshot.contextStrategy,
      status: this.snapshot.summary.status,
      task: { ...this.snapshot.task },
      initialContextRefs,
      artifactRefs: this.snapshot.initialLoad.map(item => ({
        kind: artifactKindForContext(item.kind),
        refId: item.id,
        label: item.label,
        digest: item.digest,
        range: item.range ? { ...item.range } : undefined,
        required: item.required,
      })),
      context: cloneContextBuckets(this.snapshot.context),
      diagnosis: this.snapshot.diagnosis
        ? {
            currentUnderstanding: this.snapshot.diagnosis.currentUnderstanding,
            rejectedApproaches: [...this.snapshot.diagnosis.rejectedApproaches],
            contextMines: [...this.snapshot.diagnosis.contextMines],
          }
        : undefined,
      selectedCapabilities: {
        skills: [...this.snapshot.selectedCapabilities.skills],
        mcps: [...this.snapshot.selectedCapabilities.mcps],
        assistantHooks: [...this.snapshot.selectedCapabilities.assistantHooks],
        runtimePolicyHooks: [...this.snapshot.selectedCapabilities.runtimePolicyHooks],
        tools: [...this.snapshot.selectedCapabilities.tools],
      },
      summary: {
        status: this.snapshot.summary.status,
        files: [...this.snapshot.summary.changedFiles],
        decisions: [...this.snapshot.summary.decisions],
        blockers: [...this.snapshot.summary.blockers],
        next: [...this.snapshot.summary.nextActions],
      },
      budget: {
        expectedUsage: input.budgetExpectedUsage ? { ...input.budgetExpectedUsage } : undefined,
        compactAtRatio: input.compactAtRatio ?? 0.6,
      },
      neverPropagate: [
        'primary_agent_reasoning',
        'full_chat_history',
        'unvalidated_tool_result',
        'remote_mcp_descriptor_body',
        ...(this.snapshot.context?.neverPropagate.map(ref => ref.label) ?? []),
      ],
      revision: cloneRevision(this.snapshot.revision),
      reloadPlan: cloneReloadPlan(this.snapshot.reloadPlan),
    };
  }

  toSnapshot(): HandoffPackagePlanSnapshot {
    return clonePlan(this.snapshot);
  }
}

export class HandoffPackage {
  private constructor(private readonly snapshot: HandoffPackageSnapshot) {}

  static forCompanion(input: CompanionHandoffPackageInput): HandoffPackage {
    const status = input.initialContext.length > 0 ? 'ready' : 'needs_context';
    return HandoffPackage.fromSnapshot({
      id: input.packageId,
      workflowDeclarationId: input.workflowDeclarationId,
      toAgentId: input.toAgentId,
      trigger: 'dynamic_workflow_companion',
      reviewGate: input.expectedOutput,
      conflictRule: 'consensus_report',
      contextStrategy: input.contextStrategy,
      status,
      task: {
        requestRefId: input.requestRefId,
        route: input.route,
        instruction: input.instruction,
        outputKind: outputKindForCompanion(input),
        schemaName:
          input.expectedOutput === 'workspace_edit_plan' ? 'WORKSPACE_EDIT_PLAN_SCHEMA' : undefined,
      },
      initialContextRefs: input.initialContext.map((seed, index) => ({
        id: `${input.packageId}:context:${index}`,
        kind: contextLoadKindForSeed(seed.kind),
        label: seed.label,
        path: seed.path,
        required: seed.required ?? false,
        source: contextSourceForSeed(seed),
      })),
      artifactRefs: input.initialContext.map((seed, index) => ({
        kind: artifactKindForSeed(seed, input.routeProducesWorkspaceEditPlan),
        refId: seed.path ?? `${input.packageId}:artifact:${index}`,
        label: seed.label,
        required: seed.required ?? false,
      })),
      selectedCapabilities: {
        skills: [...(input.selectedSkills ?? [])],
        mcps: [],
        assistantHooks: [],
        runtimePolicyHooks: ['before_subagent_start', 'before_response_commit'],
        tools: input.allowedTools ?? [],
      },
      summary: {
        status,
        files: input.initialContext
          .map(seed => seed.path)
          .filter((path): path is string => Boolean(path)),
        decisions: [
          `expected_output:${input.expectedOutput}`,
          `context_strategy:${input.contextStrategy}`,
          `source:${input.nodeSource}`,
        ],
        blockers: input.initialContext.length > 0 ? [] : ['handoff context is empty'],
        next: [`Run ${input.role} companion turn`, 'Project output into consensus candidates'],
      },
      budget: {
        compactAtRatio: 0.8,
      },
      neverPropagate: [
        'full_chat_history',
        'private_primary_reasoning',
        'unselected_tool_results',
        'other_companion_internal_reasoning',
      ],
    });
  }

  static fromSnapshot(snapshot: HandoffPackageSnapshot): HandoffPackage {
    return new HandoffPackage(clonePackageSnapshot(snapshot));
  }

  ref(): HandoffPackageRef {
    return HandoffPackageRef.from({ id: this.snapshot.id });
  }

  status(): HandoffPackageStatus {
    return this.packageSummary().status();
  }

  readiness(): HandoffPackageReadiness {
    const summary = this.packageSummary();
    return HandoffPackageReadiness.from({
      status: summary.status(),
      blockers: summary.blockers(),
    });
  }

  packageSummary(): HandoffPackageSummaryReview {
    return HandoffPackageSummaryReview.from(this.snapshot.summary);
  }

  transferMaterial(): HandoffTransferMaterial {
    return HandoffTransferMaterial.from(this.snapshot);
  }

  transferObservation(): HandoffPackageTransferObservation {
    return HandoffPackageTransferObservation.from(this.snapshot);
  }

  needsContext(): boolean {
    return this.readiness().needsContext();
  }

  requiresApproval(): boolean {
    return this.readiness().requiresApproval();
  }

  toSnapshot(): HandoffPackageSnapshot {
    return clonePackageSnapshot(this.snapshot);
  }
}
