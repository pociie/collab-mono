import {
  ContextPackage,
  RuntimeContextInspectionPosture,
  type ContextPackageSnapshot,
} from '../context-package/index.js';
import type {
  ExecutionConfidenceDecision,
  ExecutionConfidenceReport,
} from '../confidence/index.js';
import {
  ExecutionConfidenceRuntimeStatus,
  ExecutionConfidenceTransitionSummary,
} from '../confidence/index.js';
import {
  GateGuardrailDecisionPosture,
} from '../decision-gate/index.js';
import type {
  HandoffPackageSnapshot,
} from '../handoff/handoff-package.js';
import {
  HandoffPackage,
  HandoffReloadPlanPolicy,
} from '../handoff/handoff-package.js';
import type {
  HandoffPackageReadiness,
} from '../handoff/handoff-package-readiness.js';
import type {
  HandoffReloadPlan,
  HandoffReloadRequest,
} from '../handoff/handoff-continuation.js';
import type {
  A2AReviewerLifecyclePlanSnapshot,
  A2AReviewerWorkerSynthesisSnapshot,
} from '../runtime-collaboration/index.js';
import type {
  RuntimeRequestExecutionExpressionShadowSnapshot,
} from '../runtime-preparation/index.js';

export type RuntimePreparationTraceStatus = 'running' | 'success' | 'failed';

export type RuntimePreparationTraceKind =
  | 'context_assembly'
  | 'continuation_loaded'
  | 'handoff_package_created'
  | 'handoff_context_filtered'
  | 'handoff_revision_recorded'
  | 'handoff_reload_loaded'
  | 'handoff_reload_deferred'
  | 'handoff_reload_requested'
  | 'handoff'
  | 'guardrail'
  | 'context_inspection'
  | 'confidence'
  | 'dynamic_workflow_plan'
  | 'request_execution_expression_shadow'
  | 'phase_requirement'
  | 'a2a_reviewer_lifecycle'
  | 'a2a_reviewer_worker_synthesis';

export type RuntimePreparationTraceItem = {
  readonly kind: RuntimePreparationTraceKind;
  readonly status: RuntimePreparationTraceStatus;
  readonly summary: string;
  readonly detail: unknown;
};

export type RuntimePreparationTraceProjection = {
  readonly items: readonly RuntimePreparationTraceItem[];
};

export type RuntimePreparationTraceEvidenceItem = {
  readonly type: RuntimePreparationTraceKind;
  readonly status: RuntimePreparationTraceStatus;
  readonly summary: string;
  readonly detail: unknown;
};

export type RuntimePreparationTraceEvidenceTrailSnapshot = {
  readonly traces: readonly RuntimePreparationTraceEvidenceItem[];
};

export type RuntimePreparationAssemblyPlan = {
  readonly contextPackage: ContextPackageSnapshot;
  readonly skillLoads: readonly unknown[];
  readonly mcpLoads: readonly unknown[];
  readonly assistantHookLoads: readonly unknown[];
  readonly runtimePolicyHookLoads: readonly unknown[];
};

export class RuntimePreparationContextAssemblySummary {
  private constructor(
    private readonly materialSummary: ReturnType<ContextPackage['materialSummary']>,
    private readonly loadCounts: {
      readonly skills: number;
      readonly mcps: number;
      readonly assistantHooks: number;
      readonly runtimePolicyHooks: number;
    },
  ) {}

  static fromAssemblyPlan(assemblyPlan: RuntimePreparationAssemblyPlan): RuntimePreparationContextAssemblySummary {
    const contextPackage = ContextPackage.fromSnapshot(assemblyPlan.contextPackage);
    return new RuntimePreparationContextAssemblySummary(
      contextPackage.materialSummary(),
      {
        skills: assemblyPlan.skillLoads.length,
        mcps: assemblyPlan.mcpLoads.length,
        assistantHooks: assemblyPlan.assistantHookLoads.length,
        runtimePolicyHooks: assemblyPlan.runtimePolicyHookLoads.length,
      },
    );
  }

  status(): RuntimePreparationTraceStatus {
    return this.materialSummary.needsHandoffContext() ? 'running' : 'success';
  }

  text(): string {
    return [
      `context ${this.materialSummary.loadCount()}개`,
      `skill ${this.loadCounts.skills}개`,
      `MCP ${this.loadCounts.mcps}개`,
      `assistant hook ${this.loadCounts.assistantHooks}개`,
      `runtime policy hook ${this.loadCounts.runtimePolicyHooks}개`,
      this.materialSummary.handoffStatus() ? `handoff ${this.materialSummary.handoffStatus()}` : undefined,
      this.materialSummary.reloadRequestCount() ? `reload ${this.materialSummary.reloadRequestCount()}개` : undefined,
    ].filter(Boolean).join(' · ');
  }
}

export type RuntimePreparationGuardrailResult = {
  readonly event: string;
  readonly hookName: string;
  readonly decision: 'allow' | 'warn' | 'block' | string;
};

export type RuntimePreparationHookDispatchSummary = {
  readonly event: string;
  readonly hookCount: number;
  readonly blocked: number;
  readonly warnings: number;
  readonly modified: number;
  readonly durationMs: number;
};

export type RuntimePreparationContextInspection = {
  readonly status: 'sufficient' | 'warning' | 'insufficient' | string;
  readonly traceSummary: string;
};

export type RuntimePreparationLowConfidenceAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export type RuntimePreparationDynamicWorkflowPlan = {
  readonly status: 'prepared' | 'blocked' | string;
  readonly decision: 'single_agent' | 'spawn_agents' | 'request_context' | 'request_approval' | 'stop' | string;
  readonly nodes: readonly unknown[];
  readonly rejectedOptions: readonly unknown[];
};

export type RuntimePreparationMaterializedDynamicWorkflow = {
  readonly status: 'materialized' | 'blocked' | string;
  readonly nodes: readonly unknown[];
  readonly validation: {
    readonly status: string;
  };
};

export type RuntimePreparationPhaseRequirementDecision =
  | 'ready'
  | 'review_required'
  | 'interruption_required'
  | 'blocked';

export interface RuntimePreparationPhaseRequirementMaterial {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly decision: RuntimePreparationPhaseRequirementDecision;
  readonly agentRoleCount: number;
  readonly skillBindingCount: number;
  readonly toolGrantCount: number;
  readonly hookBindingCount: number;
  readonly artifactBindingCount: number;
  readonly configurationDecisionCount: number;
  readonly interruptionCount: number;
  readonly validationRefCount: number;
  readonly observationCategoryCount: number;
  readonly findingCount: number;
  readonly source: 'report_only';
}

export type RuntimePreparationA2AReviewerLifecycleMaterial = A2AReviewerLifecyclePlanSnapshot;
export type RuntimePreparationA2AReviewerWorkerSynthesisMaterial = A2AReviewerWorkerSynthesisSnapshot;
export type RuntimePreparationRequestExecutionExpressionShadowMaterial =
  RuntimeRequestExecutionExpressionShadowSnapshot;

export interface RuntimePreparationDynamicWorkflowTraceStatusSnapshot {
  readonly status: RuntimePreparationTraceStatus;
  readonly planStatus?: string;
  readonly workflowStatus?: string;
  readonly decision?: string;
}

export interface RuntimePreparationLowConfidenceTransitionSnapshot {
  readonly transitionRequired: boolean;
  readonly status?: RuntimePreparationTraceStatus;
  readonly score: number;
  readonly threshold: number;
  readonly action?: RuntimePreparationLowConfidenceAction;
}

export interface RuntimePreparationHookDispatchPostureSnapshot {
  readonly status: RuntimePreparationTraceStatus;
  readonly blocked: number;
  readonly warnings: number;
}

export interface RuntimePreparationHandoffReloadRequestPostureSnapshot {
  readonly status: RuntimePreparationTraceStatus;
  readonly severity: string;
}

export interface RuntimePreparationHandoffReadinessTraceStatusSnapshot {
  readonly packageStatus: RuntimePreparationTraceStatus;
  readonly continuationStatus: RuntimePreparationTraceStatus;
}

export class RuntimePreparationHandoffReadinessTraceStatus {
  private constructor(private readonly snapshotValue: RuntimePreparationHandoffReadinessTraceStatusSnapshot) {}

  static from(readiness: HandoffPackageReadiness): RuntimePreparationHandoffReadinessTraceStatus {
    return new RuntimePreparationHandoffReadinessTraceStatus({
      packageStatus: RuntimePreparationHandoffReadinessTraceStatus.packageStatusFor(readiness),
      continuationStatus: RuntimePreparationHandoffReadinessTraceStatus.continuationStatusFor(readiness),
    });
  }

  packageStatus(): RuntimePreparationTraceStatus {
    return this.snapshotValue.packageStatus;
  }

  continuationStatus(): RuntimePreparationTraceStatus {
    return this.snapshotValue.continuationStatus;
  }

  snapshot(): RuntimePreparationHandoffReadinessTraceStatusSnapshot {
    return { ...this.snapshotValue };
  }

  private static packageStatusFor(readiness: HandoffPackageReadiness): RuntimePreparationTraceStatus {
    if (readiness.ready()) return 'success';
    if (readiness.needsContext()) return 'running';
    return 'failed';
  }

  private static continuationStatusFor(readiness: HandoffPackageReadiness): RuntimePreparationTraceStatus {
    if (readiness.blocked()) return 'failed';
    if (readiness.needsContext()) return 'running';
    return 'success';
  }
}

function statusForHandoffReadiness(readiness: HandoffPackageReadiness): RuntimePreparationTraceStatus {
  return RuntimePreparationHandoffReadinessTraceStatus.from(readiness).packageStatus();
}

function statusForContinuationReadiness(readiness: HandoffPackageReadiness): RuntimePreparationTraceStatus {
  return RuntimePreparationHandoffReadinessTraceStatus.from(readiness).continuationStatus();
}

function statusForConfidenceDecision(decision: ExecutionConfidenceDecision | string): RuntimePreparationTraceStatus {
  return ExecutionConfidenceRuntimeStatus.from(decision).value();
}

function confidenceTransitionSummary(input: {
  readonly score: number;
  readonly threshold: number;
  readonly decision: ExecutionConfidenceDecision | string;
  readonly action?: RuntimePreparationLowConfidenceAction;
  readonly recommendedAgents?: readonly string[];
}): string {
  return ExecutionConfidenceTransitionSummary.from(input).summary();
}

function statusForGuardrailDecision(
  guardrail: RuntimePreparationGuardrailResult,
): RuntimePreparationTraceStatus {
  const posture = GateGuardrailDecisionPosture.from(guardrail);
  if (posture.blocksPreparation()) return 'failed';
  if (posture.warnsPreparation()) return 'running';
  return 'success';
}

function statusForContextInspection(
  inspection: RuntimePreparationContextInspection,
): RuntimePreparationTraceStatus {
  const posture = RuntimeContextInspectionPosture.fromStatus(inspection.status);
  if (posture.requiresContextRecovery()) return 'failed';
  if (posture.warnsContextReadiness()) return 'running';
  return 'success';
}

function statusForPhaseRequirementDecision(
  decision: RuntimePreparationPhaseRequirementDecision,
): RuntimePreparationTraceStatus {
  if (decision === 'blocked') return 'failed';
  if (decision === 'interruption_required' || decision === 'review_required') return 'running';
  return 'success';
}

function statusForA2AReviewerLifecycleDecision(
  decision: A2AReviewerLifecyclePlanSnapshot['decision'],
): RuntimePreparationTraceStatus {
  if (decision === 'hardening_ready_report_only') return 'success';
  if (decision === 'stopped_repeated_fingerprint' || decision === 'stopped_disagreement') {
    return 'running';
  }
  return 'failed';
}

function statusForA2AReviewerWorkerSynthesisDecision(
  decision: A2AReviewerWorkerSynthesisSnapshot['decision'],
): RuntimePreparationTraceStatus {
  if (decision === 'ready_for_synthesis_report_only') return 'success';
  if (decision === 'stopped_repeated_fingerprint' || decision === 'stopped_disagreement') {
    return 'running';
  }
  return 'failed';
}

export class RuntimePreparationDynamicWorkflowTraceStatus {
  private constructor(private readonly value: RuntimePreparationDynamicWorkflowTraceStatusSnapshot) {}

  static from(input: {
    readonly plan?: RuntimePreparationDynamicWorkflowPlan;
    readonly workflow?: RuntimePreparationMaterializedDynamicWorkflow;
  }): RuntimePreparationDynamicWorkflowTraceStatus {
    return new RuntimePreparationDynamicWorkflowTraceStatus({
      status: RuntimePreparationDynamicWorkflowTraceStatus.statusFor(input),
      planStatus: input.plan?.status,
      workflowStatus: input.workflow?.status,
      decision: input.plan?.decision,
    });
  }

  status(): RuntimePreparationTraceStatus {
    return this.value.status;
  }

  failed(): boolean {
    return this.value.status === 'failed';
  }

  running(): boolean {
    return this.value.status === 'running';
  }

  succeeded(): boolean {
    return this.value.status === 'success';
  }

  snapshot(): RuntimePreparationDynamicWorkflowTraceStatusSnapshot {
    return { ...this.value };
  }

  private static statusFor(input: {
    readonly plan?: RuntimePreparationDynamicWorkflowPlan;
    readonly workflow?: RuntimePreparationMaterializedDynamicWorkflow;
  }): RuntimePreparationTraceStatus {
    if (!input.plan || !input.workflow) return 'success';
    if (input.workflow.status === 'blocked' || input.plan.status === 'blocked') return 'failed';
    if (input.plan.decision === 'request_context' ||
      input.plan.decision === 'request_approval' ||
      input.plan.decision === 'stop') {
      return 'failed';
    }
    if (input.plan.decision === 'single_agent') return 'success';
    return 'running';
  }
}

export class RuntimePreparationLowConfidenceTransition {
  private constructor(private readonly snapshotValue: RuntimePreparationLowConfidenceTransitionSnapshot) {}

  static from(input: {
    readonly confidence: Pick<ExecutionConfidenceReport, 'score' | 'threshold'>;
    readonly lowConfidenceAction?: RuntimePreparationLowConfidenceAction;
  }): RuntimePreparationLowConfidenceTransition {
    const transitionRequired = input.confidence.score < input.confidence.threshold;
    return new RuntimePreparationLowConfidenceTransition({
      transitionRequired,
      status: transitionRequired
        ? RuntimePreparationLowConfidenceTransition.statusFor(input.lowConfidenceAction)
        : undefined,
      score: input.confidence.score,
      threshold: input.confidence.threshold,
      action: input.lowConfidenceAction,
    });
  }

  required(): boolean {
    return this.snapshotValue.transitionRequired;
  }

  status(): RuntimePreparationTraceStatus | undefined {
    return this.snapshotValue.status;
  }

  blocksRuntime(): boolean {
    return this.snapshotValue.status === 'failed';
  }

  snapshot(): RuntimePreparationLowConfidenceTransitionSnapshot {
    return { ...this.snapshotValue };
  }

  private static statusFor(
    action: RuntimePreparationLowConfidenceAction | undefined,
  ): RuntimePreparationTraceStatus {
    return action === 'stop' ? 'failed' : 'running';
  }
}

export class RuntimePreparationHookDispatchPosture {
  private constructor(private readonly value: RuntimePreparationHookDispatchPostureSnapshot) {}

  static from(summary: Pick<RuntimePreparationHookDispatchSummary, 'blocked' | 'warnings'>): RuntimePreparationHookDispatchPosture {
    return new RuntimePreparationHookDispatchPosture({
      status: RuntimePreparationHookDispatchPosture.statusFor(summary),
      blocked: summary.blocked,
      warnings: summary.warnings,
    });
  }

  status(): RuntimePreparationTraceStatus {
    return this.value.status;
  }

  blocked(): boolean {
    return this.value.status === 'failed';
  }

  warns(): boolean {
    return this.value.status === 'running';
  }

  snapshot(): RuntimePreparationHookDispatchPostureSnapshot {
    return { ...this.value };
  }

  private static statusFor(
    summary: Pick<RuntimePreparationHookDispatchSummary, 'blocked' | 'warnings'>,
  ): RuntimePreparationTraceStatus {
    if (summary.blocked > 0) return 'failed';
    if (summary.warnings > 0) return 'running';
    return 'success';
  }
}

export class RuntimePreparationHandoffReloadRequestPosture {
  private constructor(private readonly value: RuntimePreparationHandoffReloadRequestPostureSnapshot) {}

  static from(request: Pick<HandoffReloadRequest, 'severity'>): RuntimePreparationHandoffReloadRequestPosture {
    return new RuntimePreparationHandoffReloadRequestPosture({
      status: RuntimePreparationHandoffReloadRequestPosture.statusFor(request.severity),
      severity: request.severity,
    });
  }

  status(): RuntimePreparationTraceStatus {
    return this.value.status;
  }

  blocksPreparation(): boolean {
    return this.value.status === 'failed';
  }

  warnsPreparation(): boolean {
    return this.value.status === 'running';
  }

  snapshot(): RuntimePreparationHandoffReloadRequestPostureSnapshot {
    return { ...this.value };
  }

  private static statusFor(severity: string): RuntimePreparationTraceStatus {
    if (severity === 'blocking') return 'failed';
    if (severity === 'warning') return 'running';
    return 'success';
  }
}

export class RuntimePreparationTraceEvidenceTrail {
  private constructor(private readonly value: RuntimePreparationTraceEvidenceTrailSnapshot) {}

  static from(items: readonly RuntimePreparationTraceItem[]): RuntimePreparationTraceEvidenceTrail {
    return new RuntimePreparationTraceEvidenceTrail({
      traces: items.map(item => ({
        type: item.kind,
        status: item.status,
        summary: item.summary,
        detail: cloneTraceDetail(item.detail),
      })),
    });
  }

  traces(): readonly RuntimePreparationTraceEvidenceItem[] {
    return this.value.traces.map(trace => ({
      type: trace.type,
      status: trace.status,
      summary: trace.summary,
      detail: cloneTraceDetail(trace.detail),
    }));
  }

  snapshot(): RuntimePreparationTraceEvidenceTrailSnapshot {
    return {
      traces: this.traces(),
    };
  }
}

export class RuntimePreparationTraceTimeline {
  private readonly itemsValue: RuntimePreparationTraceItem[];

  private constructor(items: readonly RuntimePreparationTraceItem[]) {
    this.itemsValue = items.map(cloneTraceItem);
  }

  static start(): RuntimePreparationTraceTimeline {
    return new RuntimePreparationTraceTimeline([]);
  }

  record(item: RuntimePreparationTraceItem): void {
    this.itemsValue.push(cloneTraceItem(item));
  }

  recordMany(items: readonly RuntimePreparationTraceItem[]): void {
    this.itemsValue.push(...items.map(cloneTraceItem));
  }

  recordOptional(item?: RuntimePreparationTraceItem): void {
    if (!item) return;
    this.record(item);
  }

  evidenceTrail(): RuntimePreparationTraceEvidenceTrail {
    return RuntimePreparationTraceEvidenceTrail.from(this.itemsValue);
  }

  items(): readonly RuntimePreparationTraceItem[] {
    return this.itemsValue.map(cloneTraceItem);
  }
}

export class RuntimePreparationHandoffTraceSequence {
  private constructor(private readonly handoffPackage: HandoffPackageSnapshot) {}

  static from(input: {
    readonly handoffPackage: HandoffPackageSnapshot;
  }): RuntimePreparationHandoffTraceSequence {
    return new RuntimePreparationHandoffTraceSequence(cloneTraceDetail(input.handoffPackage));
  }

  openingItems(): readonly RuntimePreparationTraceItem[] {
    return RuntimePreparationTrace.handoffPackage({
      handoffPackage: this.handoffPackage,
    });
  }

  completionItems(input?: {
    readonly reloadRequests?: readonly HandoffReloadRequest[];
  }): readonly RuntimePreparationTraceItem[] {
    return [
      ...(input?.reloadRequests ?? []).map(request => RuntimePreparationTrace.handoffReloadRequested({ request })),
      RuntimePreparationTrace.handoff({
        handoffPackage: this.handoffPackage,
      }),
    ];
  }

  items(input?: {
    readonly reloadRequests?: readonly HandoffReloadRequest[];
  }): readonly RuntimePreparationTraceItem[] {
    return [
      ...this.openingItems(),
      ...this.completionItems(input),
    ];
  }
}

export interface RuntimePreparationHandoffTraceMaterialSelection<T> {
  absent(): T;
  present(material: RuntimePreparationHandoffTraceMaterialEntry): T;
}

export class RuntimePreparationHandoffTraceMaterialEntry {
  private constructor(private readonly handoffPackage: HandoffPackageSnapshot) {}

  static from(input: {
    readonly handoffPackage: HandoffPackageSnapshot;
  }): RuntimePreparationHandoffTraceMaterialEntry {
    return new RuntimePreparationHandoffTraceMaterialEntry(cloneTraceDetail(input.handoffPackage));
  }

  packageSnapshot(): HandoffPackageSnapshot {
    return cloneTraceDetail(this.handoffPackage);
  }

  traceSequence(): RuntimePreparationHandoffTraceSequence {
    return RuntimePreparationHandoffTraceSequence.from({
      handoffPackage: this.handoffPackage,
    });
  }
}

export class RuntimePreparationHandoffTraceMaterial {
  private constructor(private readonly handoffPackage?: HandoffPackageSnapshot) {}

  static fromOptionalPackage(input: {
    readonly handoffPackage?: HandoffPackageSnapshot;
  }): RuntimePreparationHandoffTraceMaterial {
    return new RuntimePreparationHandoffTraceMaterial(
      input.handoffPackage
        ? cloneTraceDetail(input.handoffPackage)
        : undefined,
    );
  }

  select<T>(selection: RuntimePreparationHandoffTraceMaterialSelection<T>): T {
    if (!this.handoffPackage) {
      return selection.absent();
    }

    return selection.present(RuntimePreparationHandoffTraceMaterialEntry.from({
      handoffPackage: this.handoffPackage,
    }));
  }
}

export class RuntimePreparationTrace {
  static contextAssembly(input: {
    readonly assemblyPlan: RuntimePreparationAssemblyPlan;
  }): RuntimePreparationTraceItem {
    const { assemblyPlan } = input;
    const summary = RuntimePreparationContextAssemblySummary.fromAssemblyPlan(assemblyPlan);
    return {
      kind: 'context_assembly',
      status: summary.status(),
      summary: summary.text(),
      detail: cloneTraceDetail(assemblyPlan),
    };
  }

  static handoffPackage(input: {
    readonly handoffPackage: HandoffPackageSnapshot;
  }): readonly RuntimePreparationTraceItem[] {
    const handoffPackage = HandoffPackage.fromSnapshot(input.handoffPackage);
    const readiness = handoffPackage.readiness();
    const observation = handoffPackage.transferObservation();
    const items: RuntimePreparationTraceItem[] = [];
    const continuation = observation.continuation();
    if (continuation) {
      items.push({
        kind: 'continuation_loaded',
        status: statusForContinuationReadiness(readiness),
        summary: [
          `state=${continuation.stateId}`,
          `reusable=${continuation.reusableRefCount}`,
          `stale=${continuation.staleRefCount}`,
        ].join(' · '),
        detail: cloneTraceDetail({
          type: 'continuation_loaded',
          stateId: continuation.stateId,
          status: continuation.status,
          reusedRefs: continuation.reusableRefCount,
          staleRefs: continuation.staleRefCount,
          revision: continuation.revision,
        }),
      });
    }
    items.push({
      kind: 'handoff_package_created',
      status: statusForHandoffReadiness(readiness),
      summary: [
        `package=${observation.packageId()}`,
        `to=${observation.toAgentId() ?? 'unknown'}`,
        `status=${observation.status()}`,
      ].join(' · '),
      detail: cloneTraceDetail({
        type: 'handoff_package_created',
        packageId: observation.packageId(),
        toAgentId: observation.toAgentId(),
        status: observation.status(),
        route: observation.route(),
      }),
    });
    const filteredContext = observation.filteredContext();
    if (filteredContext) {
      items.push({
        kind: 'handoff_context_filtered',
        status: 'running',
        summary: [
          `package=${observation.packageId()}`,
          `removed=${filteredContext.removedRefCount}`,
        ].join(' · '),
        detail: cloneTraceDetail({
          type: 'handoff_context_filtered',
          packageId: observation.packageId(),
          removedRefs: filteredContext.removedRefCount,
          reasons: filteredContext.reasons,
        }),
      });
    }
    const revision = observation.revision();
    if (revision) {
      items.push({
        kind: 'handoff_revision_recorded',
        status: 'success',
        summary: [
          `state=${revision.stateId ?? 'unknown'}`,
          `version=${revision.version}`,
        ].join(' · '),
        detail: cloneTraceDetail({
          type: 'handoff_revision_recorded',
          stateId: revision.stateId,
          version: revision.version,
          reason: revision.reason,
        }),
      });
    }
    const reloadPlan = observation.reloadPlan();
    if (reloadPlan && observation.hasReloadRequests()) {
      items.push(RuntimePreparationTrace.handoffReloadLoaded({
        handoffPackageId: observation.packageId(),
        reloadPlan,
      }));
    }
    return items;
  }

  static handoffReloadLoaded(input: {
    readonly handoffPackageId: string;
    readonly reloadPlan: HandoffReloadPlan;
  }): RuntimePreparationTraceItem {
    const { reloadPlan } = input;
    const requirement = HandoffReloadPlanPolicy.from(reloadPlan).requirement();
    return {
      kind: 'handoff_reload_loaded',
      status: requirement.requiresOperatorReview() ? 'running' : 'success',
      summary: [
        `${requirement.requestIds().length} reload requests`,
        `include=${requirement.includeIds().length}`,
        `exclude=${requirement.excludeIds().length}`,
        requirement.requiresOperatorReview() ? 'operator review required' : undefined,
      ].filter(Boolean).join(' · '),
      detail: cloneTraceDetail({
        type: 'handoff_reload_loaded',
        requestIds: requirement.requestIds(),
        includeRefs: requirement.includeIds().length,
        excludeRefs: requirement.excludeIds().length,
        requiredContextKinds: requirement.requiredContextKinds(),
        requiresOperatorReview: requirement.requiresOperatorReview(),
        resultingHandoffPackageId: input.handoffPackageId,
      }),
    };
  }

  static handoffReloadDeferred(input: {
    readonly reloadPlan: HandoffReloadPlan;
  }): RuntimePreparationTraceItem {
    const { reloadPlan } = input;
    const requirement = HandoffReloadPlanPolicy.from(reloadPlan).requirement();
    return {
      kind: 'handoff_reload_deferred',
      status: 'running',
      summary: [
        `${requirement.requestIds().length} reload requests deferred`,
        'handoff package not materialized',
      ].join(' · '),
      detail: cloneTraceDetail({
        type: 'handoff_reload_deferred',
        requestIds: requirement.requestIds(),
        includeRefs: requirement.includeIds().length,
        excludeRefs: requirement.excludeIds().length,
        requiredContextKinds: requirement.requiredContextKinds(),
        requiresOperatorReview: requirement.requiresOperatorReview(),
        reason: 'handoff package was not materialized for this runtime route',
      }),
    };
  }

  static deferredHandoffReload(input: {
    readonly handoffPackage?: HandoffPackageSnapshot;
    readonly reloadPlan?: HandoffReloadPlan;
  }): RuntimePreparationTraceItem | undefined {
    if (input.handoffPackage) return undefined;
    if (!input.reloadPlan) return undefined;

    const requirement = HandoffReloadPlanPolicy.from(input.reloadPlan).requirement();
    if (!requirement.hasReloadRequests()) return undefined;

    return RuntimePreparationTrace.handoffReloadDeferred({
      reloadPlan: input.reloadPlan,
    });
  }

  static handoffReloadRequested(input: {
    readonly request: HandoffReloadRequest;
  }): RuntimePreparationTraceItem {
    const { request } = input;
    const posture = RuntimePreparationHandoffReloadRequestPosture.from(request);
    return {
      kind: 'handoff_reload_requested',
      status: posture.status(),
      summary: [
        `${request.severity}:${request.reason}`,
        request.summary,
      ].join(' · '),
      detail: cloneTraceDetail({
        type: 'handoff_reload_requested',
        requestId: request.id,
        packageId: request.handoffPackageId,
        stateId: request.continuationStateId,
        severity: request.severity,
        status: request.status,
        missingEvidence: request.missingEvidence,
        reloadPlan: request.reloadPlan,
        suggestedHandoffUpdate: request.suggestedHandoffUpdate,
      }),
    };
  }

  static handoff(input: {
    readonly handoffPackage: HandoffPackageSnapshot;
  }): RuntimePreparationTraceItem {
    const handoffPackage = HandoffPackage.fromSnapshot(input.handoffPackage);
    const readiness = handoffPackage.readiness();
    const observation = handoffPackage.transferObservation();
    return {
      kind: 'handoff',
      status: statusForHandoffReadiness(readiness),
      summary: [
        `${observation.fromAgentId() ?? 'unknown'} -> ${observation.toAgentId() ?? 'unknown'}`,
        `status=${observation.status()}`,
        `${observation.initialContextRefCount()} initial refs`,
      ].join(' · '),
      detail: cloneTraceDetail(handoffPackage.toSnapshot()),
    };
  }

  static guardrail(input: {
    readonly guardrail: RuntimePreparationGuardrailResult;
  }): RuntimePreparationTraceItem {
    const { guardrail } = input;
    return {
      kind: 'guardrail',
      status: statusForGuardrailDecision(guardrail),
      summary: `${guardrail.event}:${guardrail.hookName} -> ${guardrail.decision}`,
      detail: cloneTraceDetail(guardrail),
    };
  }

  static hookDispatch(input: {
    readonly summary: RuntimePreparationHookDispatchSummary;
  }): RuntimePreparationTraceItem {
    const { summary } = input;
    const posture = RuntimePreparationHookDispatchPosture.from(summary);
    return {
      kind: 'guardrail',
      status: posture.status(),
      summary: [
        `${summary.event} dispatch`,
        `hooks=${summary.hookCount}`,
        `block=${summary.blocked}`,
        `warn=${summary.warnings}`,
        `modify=${summary.modified}`,
        `durationMs=${summary.durationMs}`,
      ].join(' · '),
      detail: cloneTraceDetail(summary),
    };
  }

  static contextInspection(input: {
    readonly inspection: RuntimePreparationContextInspection;
  }): RuntimePreparationTraceItem {
    const { inspection } = input;
    return {
      kind: 'context_inspection',
      status: statusForContextInspection(inspection),
      summary: inspection.traceSummary,
      detail: cloneTraceDetail(inspection),
    };
  }

  static confidence(input: {
    readonly confidence: ExecutionConfidenceReport;
    readonly lowConfidenceAction?: RuntimePreparationLowConfidenceAction;
  }): RuntimePreparationTraceItem {
    return {
      kind: 'confidence',
      status: statusForConfidenceDecision(input.confidence.decision),
      summary: input.confidence.traceSummary,
      detail: cloneTraceDetail({ ...input.confidence, lowConfidenceAction: input.lowConfidenceAction }),
    };
  }

  static lowConfidenceTransition(input: {
    readonly confidence: ExecutionConfidenceReport;
    readonly lowConfidenceAction?: RuntimePreparationLowConfidenceAction;
  }): RuntimePreparationTraceItem | undefined {
    const transition = RuntimePreparationLowConfidenceTransition.from(input);
    if (!transition.required()) return undefined;
    return {
      kind: 'handoff',
      status: transition.status() ?? 'running',
      summary: confidenceTransitionSummary({
        score: input.confidence.score,
        threshold: input.confidence.threshold,
        decision: input.confidence.decision,
        action: input.lowConfidenceAction,
        recommendedAgents: input.confidence.recommendedAgents,
      }),
      detail: {
        confidenceDecision: input.confidence.decision,
        lowConfidenceAction: input.lowConfidenceAction,
        recommendedAgents: cloneTraceDetail(input.confidence.recommendedAgents),
        missingContext: cloneTraceDetail(input.confidence.missingContext),
        risks: cloneTraceDetail(input.confidence.risks),
        spawnBudget: cloneTraceDetail(input.confidence.spawnBudget),
      },
    };
  }

  static dynamicWorkflowPlan(input: {
    readonly plan: RuntimePreparationDynamicWorkflowPlan;
    readonly workflow: RuntimePreparationMaterializedDynamicWorkflow;
    readonly capabilityCards: readonly unknown[];
  }): RuntimePreparationTraceItem {
    return {
      kind: 'dynamic_workflow_plan',
      status: RuntimePreparationDynamicWorkflowTraceStatus.from({
        plan: input.plan,
        workflow: input.workflow,
      }).status(),
      summary: [
        `${input.plan.decision}`,
        `nodes ${input.plan.nodes.length}`,
        `materialized ${input.workflow.nodes.length}`,
        `validation ${input.workflow.validation.status}`,
        `rejected ${input.plan.rejectedOptions.length}`,
      ].join(' · '),
      detail: {
        plan: cloneTraceDetail(input.plan),
        capabilityCards: cloneTraceDetail(input.capabilityCards),
        materialized: cloneTraceDetail(input.workflow),
      },
    };
  }

  static dynamicWorkflowPreparation(input: {
    readonly plan?: RuntimePreparationDynamicWorkflowPlan;
    readonly workflow?: RuntimePreparationMaterializedDynamicWorkflow;
    readonly capabilityCards: readonly unknown[];
  }): RuntimePreparationTraceItem | undefined {
    if (!input.plan) return undefined;
    if (!input.workflow) return undefined;
    return RuntimePreparationTrace.dynamicWorkflowPlan({
      plan: input.plan,
      workflow: input.workflow,
      capabilityCards: input.capabilityCards,
    });
  }

  static phaseRequirement(input: {
    readonly requirement: RuntimePreparationPhaseRequirementMaterial;
  }): RuntimePreparationTraceItem {
    const { requirement } = input;
    return {
      kind: 'phase_requirement',
      status: statusForPhaseRequirementDecision(requirement.decision),
      summary: [
        `phase=${requirement.phaseId}`,
        `decision=${requirement.decision}`,
        `roles=${requirement.agentRoleCount}`,
        `artifacts=${requirement.artifactBindingCount}`,
        `interruptions=${requirement.interruptionCount}`,
        `findings=${requirement.findingCount}`,
      ].join(' · '),
      detail: cloneTraceDetail(requirement),
    };
  }

  static requestExecutionExpressionShadow(input: {
    readonly shadow: RuntimePreparationRequestExecutionExpressionShadowMaterial;
  }): RuntimePreparationTraceItem {
    const { shadow } = input;
    const status = shadow.status === 'invalid'
      ? 'failed'
      : ['hold', 'superseded'].includes(shadow.status)
        ? 'running'
        : 'success';
    return {
      kind: 'request_execution_expression_shadow',
      status,
      summary: [
        `status=${shadow.status}`,
        `mode=${shadow.mode ?? 'not_selected'}`,
        `topology=${shadow.topologyRequirement ?? 'not_selected'}`,
        `findings=${shadow.findingCodes.length}`,
      ].join(' · '),
      detail: cloneTraceDetail(shadow),
    };
  }

  static a2aReviewerLifecycle(input: {
    readonly lifecycle: RuntimePreparationA2AReviewerLifecycleMaterial;
  }): RuntimePreparationTraceItem {
    const { lifecycle } = input;
    return {
      kind: 'a2a_reviewer_lifecycle',
      status: statusForA2AReviewerLifecycleDecision(lifecycle.decision),
      summary: [
        `scenario=${lifecycle.scenarioId}`,
        `decision=${lifecycle.decision}`,
        `mode=${lifecycle.mode}`,
        `roles=${lifecycle.roleCount}`,
        `rollback=${lifecycle.controls.rollbackMode}`,
        `boundary=${lifecycle.boundaryGrantKinds.length}`,
        `stops=${lifecycle.stopReasons.length}`,
      ].join(' · '),
      detail: cloneTraceDetail(lifecycle),
    };
  }

  static a2aReviewerWorkerSynthesis(input: {
    readonly synthesis: RuntimePreparationA2AReviewerWorkerSynthesisMaterial;
  }): RuntimePreparationTraceItem {
    const { synthesis } = input;
    return {
      kind: 'a2a_reviewer_worker_synthesis',
      status: statusForA2AReviewerWorkerSynthesisDecision(synthesis.decision),
      summary: [
        `scenario=${synthesis.scenarioId}`,
        `decision=${synthesis.decision}`,
        `state=${synthesis.synthesisState}`,
        `workers=${synthesis.completedWorkerCount}`,
        `disagreements=${synthesis.disagreementCount}`,
        `rollback=${synthesis.rollbackMode}`,
        `boundary=${synthesis.boundaryGrantKinds.length}`,
        `stops=${synthesis.stopReasons.length}`,
      ].join(' · '),
      detail: cloneTraceDetail(synthesis),
    };
  }
}

const cloneTraceDetail = <T>(detail: T): T =>
  cloneUnknown(detail) as T;

const cloneTraceItem = (item: RuntimePreparationTraceItem): RuntimePreparationTraceItem => ({
  kind: item.kind,
  status: item.status,
  summary: item.summary,
  detail: cloneTraceDetail(item.detail),
});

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
