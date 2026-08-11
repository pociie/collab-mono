import type {
  PlanRuntimeContextDisclosure,
  PlanRuntimeContextDisclosureResult,
  RuntimeDisclosureBudgetSnapshot,
} from '@collab/feature-agent-runtime/inbound';
import type {
  RuntimeContextDisclosureShadowObservationInput,
  RuntimeContextDisclosureShadowObserver,
  RuntimeContextDisclosureStructuredOutput,
} from '../../../application/ports/outbound/runtime/runtime-context-disclosure-shadow-observer.js';
import type { RunTraceRecorder } from '../../../application/ports/outbound/run/run-state-collaboration.js';

const DEFAULT_BUDGET: RuntimeDisclosureBudgetSnapshot = {
  maxRounds: 1,
  maxCandidates: 8,
  maxAdmittedItems: 4,
  maxBodyItems: 2,
  maxEstimatedTokens: 2_000,
};

export interface RuntimeContextDisclosurePlannerFactory {
  create(
    generateStructuredOutput: RuntimeContextDisclosureStructuredOutput,
  ): PlanRuntimeContextDisclosure;
}

export interface AgentRuntimeContextDisclosureShadowObserverOptions {
  readonly enabled: boolean;
  readonly runs: RunTraceRecorder;
  readonly plannerFactory: RuntimeContextDisclosurePlannerFactory;
  readonly budget?: RuntimeDisclosureBudgetSnapshot;
}

export class AgentRuntimeContextDisclosureShadowObserver implements RuntimeContextDisclosureShadowObserver {
  private readonly plannerFactory: RuntimeContextDisclosurePlannerFactory;
  private readonly budget: RuntimeDisclosureBudgetSnapshot;

  constructor(private readonly options: AgentRuntimeContextDisclosureShadowObserverOptions) {
    this.plannerFactory = options.plannerFactory;
    this.budget = { ...(options.budget ?? DEFAULT_BUDGET) };
  }

  observe(input: RuntimeContextDisclosureShadowObservationInput): void {
    if (!this.options.enabled) return;
    if (!input.workspacePath) {
      this.recordFailure(input, 'workspace_boundary_unavailable');
      return;
    }

    let planner: PlanRuntimeContextDisclosure;
    try {
      planner = this.plannerFactory.create(input.generateStructuredOutput);
    } catch {
      this.recordFailure(input, 'shadow_composition_failed');
      return;
    }

    void planner
      .conduct({
        workspaceRoot: input.workspacePath,
        requestRefId: input.requestRefId,
        requestSummary: input.requestSummary,
        budget: this.budget,
      })
      .then(result => this.recordSuccess(input, result))
      .catch(() => this.recordFailure(input, 'shadow_evaluation_failed'));
  }

  private recordSuccess(
    input: RuntimeContextDisclosureShadowObservationInput,
    result: PlanRuntimeContextDisclosureResult,
  ): void {
    const descriptorCounts = countBy(result.index.descriptors.map(descriptor => descriptor.kind));
    const rejectionCounts = countBy(
      result.admission.decisions
        .filter(decision => decision.decision === 'rejected')
        .map(decision => decision.reason),
    );
    this.options.runs.emitRunTrace(input.client, {
      runId: input.runId,
      runKind: 'orchestrator',
      type: 'context_assembly',
      status: 'success',
      summary: 'Runtime context progressive disclosure shadow를 평가했습니다.',
      detail: {
        source: 'report_only',
        indexDigest: result.index.indexDigest,
        sourceRevision: result.index.sourceRevision,
        descriptorCount: result.index.descriptors.length,
        descriptorCounts,
        selector: result.recommendation.selector,
        candidateCount: result.recommendation.candidates.length,
        admittedCount: result.admission.decisions.filter(
          decision => decision.decision === 'admitted',
        ).length,
        rejectedCount: result.admission.decisions.filter(
          decision => decision.decision === 'rejected',
        ).length,
        rejectionCounts,
        estimatedTokens: result.admission.usage.estimatedTokens,
        roundsUsed: result.admission.usage.roundsUsed,
        authorityEffect: 'none',
        rollbackDisposition: 'disable-runtime-context-disclosure-shadow',
      },
    });
  }

  private recordFailure(
    input: RuntimeContextDisclosureShadowObservationInput,
    reason: RuntimeContextDisclosureShadowFailureReason,
  ): void {
    this.options.runs.emitRunTrace(input.client, {
      runId: input.runId,
      runKind: 'orchestrator',
      type: 'context_assembly',
      status: 'failed',
      summary: 'Runtime context progressive disclosure shadow를 완료하지 못했습니다.',
      detail: {
        source: 'report_only',
        reason,
        authorityEffect: 'none',
        rollbackDisposition: 'disable-runtime-context-disclosure-shadow',
      },
    });
  }
}

type RuntimeContextDisclosureShadowFailureReason =
  | 'workspace_boundary_unavailable'
  | 'shadow_composition_failed'
  | 'shadow_evaluation_failed';

function countBy(values: readonly string[]): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}
