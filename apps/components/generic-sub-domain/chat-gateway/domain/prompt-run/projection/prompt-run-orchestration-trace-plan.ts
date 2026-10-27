import type { PromptRunTraceIntent } from '../lifecycle/prompt-run-start.js';
import type {
  PromptRunContextEvidenceDecision,
  PromptRunContextEvidenceRef,
  PromptRunContextEvidenceRouteContext,
} from '../context/prompt-run-context-evidence-projection.js';
import { PromptRunContextEvidenceProjection } from '../context/prompt-run-context-evidence-projection.js';
import type { PromptRunRuntimeArtifactBundleRef } from '../runtime/prompt-run-artifact-override-projection.js';
import { PromptRunArtifactOverrideProjection } from '../runtime/prompt-run-artifact-override-projection.js';
import type { RuntimeArtifactOverrideDiagnostic } from '../runtime/runtime-artifact-overlay.js';
import type { PromptRunStructuredRouteDecision } from '../route/prompt-run-routing-decision-projection.js';
import { PromptRunRoutingDecisionProjection } from '../route/prompt-run-routing-decision-projection.js';
import {
  PromptRunContinuationStateProjection,
  type PromptRunContinuationLoadedTraceInput,
} from '../context/prompt-run-continuation-state-projection.js';
import type {
  PromptRunRuntimeClaimRouteSnapshot,
  PromptRunRuntimeClaimSnapshot,
  PromptRunRoutingMode,
  PromptRunRuntimeExecutionShapeSnapshot,
} from '../runtime/prompt-run-runtime-claim-projection.js';
import { PromptRunRuntimeClaimProjection } from '../runtime/prompt-run-runtime-claim-projection.js';
import type { ConversationInstructionRoute } from '../snapshot/prompt-run-conversation-snapshots.js';
import type { PromptRuntimeRoute } from '../route/prompt-route.js';

export interface PromptRunRuntimeClaimExecutionPlan {
  readonly progressMessages: readonly string[];
  readonly trace: PromptRunTraceIntent;
  readonly executionShape: PromptRunRuntimeExecutionShapeSnapshot;
}

export interface PromptRunContinuationLoadedTraceDetail {
  readonly signal: PromptRunContinuationLoadedTraceInput['signal'];
  readonly state: PromptRunContinuationLoadedTraceInput['state'];
  readonly routeContractId: PromptRunContinuationLoadedTraceInput['routeContractId'];
}

export interface PromptRunContextAssemblyTracesInput {
  readonly runId: string;
  readonly runKind: PromptRunTraceIntent['runKind'];
  readonly continuation?: PromptRunContinuationLoadedTraceDetail;
  readonly contextEvidence: {
    readonly routeContext: PromptRunContextEvidenceRouteContext;
    readonly refs: readonly PromptRunContextEvidenceRef[];
    readonly decisions: readonly PromptRunContextEvidenceDecision[];
  };
  readonly structuredRouteDecision?: PromptRunStructuredRouteDecision;
  readonly artifactOverride: {
    readonly overrideSource: string;
    readonly artifactBundle?: PromptRunRuntimeArtifactBundleRef;
    readonly diagnostics: readonly RuntimeArtifactOverrideDiagnostic[];
  };
  readonly compactedKinds: readonly string[];
}

export class PromptRunOrchestrationTracePlan {
  static contextAssemblyTraces(
    input: PromptRunContextAssemblyTracesInput,
  ): readonly PromptRunTraceIntent[] {
    const artifactOverrideTraceStep = PromptRunArtifactOverrideProjection.guardrailTraceStep({
      runId: input.runId,
      runKind: input.runKind,
      ...input.artifactOverride,
    });
    const materializedContextTraceStep = PromptRunContextEvidenceProjection.materializedTraceStep({
      runId: input.runId,
      runKind: input.runKind,
      ...input.contextEvidence,
    });
    const compactionTraceStep = PromptRunContextEvidenceProjection.compactionTraceStep({
      runId: input.runId,
      runKind: input.runKind,
      compactedKinds: input.compactedKinds,
    });
    return [
      input.continuation
        ? PromptRunContinuationStateProjection.loadedTrace({
            runId: input.runId,
            runKind: input.runKind,
            ...input.continuation,
          })
        : undefined,
      materializedContextTraceStep.kind === 'emit' ? materializedContextTraceStep.trace : undefined,
      input.structuredRouteDecision
        ? PromptRunRoutingDecisionProjection.structuredRouterTrace({
            runId: input.runId,
            runKind: input.runKind,
            decision: input.structuredRouteDecision,
          })
        : undefined,
      artifactOverrideTraceStep.kind === 'emit' ? artifactOverrideTraceStep.trace : undefined,
      compactionTraceStep.kind === 'emit' ? compactionTraceStep.trace : undefined,
    ].filter((trace): trace is PromptRunTraceIntent => Boolean(trace));
  }

  static runtimeClaimExecution(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly routeLabel: string;
    readonly routingMode: PromptRunRoutingMode;
    readonly route: ConversationInstructionRoute;
    readonly runtimeRoute: PromptRuntimeRoute;
    readonly routeSnapshot: PromptRunRuntimeClaimRouteSnapshot;
    readonly routingContextSummary: unknown;
    readonly contextEvidenceSettings: unknown;
    readonly boundFlowIds: readonly string[];
    readonly runtimeClaim: PromptRunRuntimeClaimSnapshot;
  }): PromptRunRuntimeClaimExecutionPlan {
    const executionShape = PromptRunRuntimeClaimProjection.executionShape({
      routingMode: input.routingMode,
      routeLabel: input.routeLabel,
      runtimeRoute: input.runtimeRoute,
      routeSnapshot: input.routeSnapshot,
      runtimeClaim: input.runtimeClaim,
    });
    return {
      progressMessages: PromptRunRuntimeClaimProjection.progressMessages({
        executionShape,
      }),
      trace: PromptRunRuntimeClaimProjection.executionTrace({
        ...input,
        executionShape,
      }),
      executionShape,
    };
  }
}
