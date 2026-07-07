import type {
  EvaluateHandoffEvidenceGate,
} from './ports/inbound/evaluate-handoff-evidence-gate.js';
import {
  RuntimePreparationHandoffTraceMaterial,
  RuntimePreparationTrace,
  RuntimePreparationTraceTimeline,
} from '../domain/trace/index.js';
import type {
  HandoffPackageSnapshot,
} from '../domain/handoff/index.js';

export interface PreparationTraceSection<TInput> {
  record(input: TInput): void;
}

export interface HandoffTraceSectionInput {
  readonly timeline: RuntimePreparationTraceTimeline;
  readonly runId: string;
  readonly requestRefId: string;
  readonly handoffPackage?: HandoffPackageSnapshot;
}

export interface ContextAssemblyTraceSectionInput {
  readonly timeline: RuntimePreparationTraceTimeline;
  readonly assemblyPlan: Parameters<typeof RuntimePreparationTrace.contextAssembly>[0]['assemblyPlan'];
}

export interface DeferredReloadTraceSectionInput {
  readonly timeline: RuntimePreparationTraceTimeline;
  readonly handoffPackage?: Parameters<typeof RuntimePreparationTrace.deferredHandoffReload>[0]['handoffPackage'];
  readonly reloadPlan?: Parameters<typeof RuntimePreparationTrace.deferredHandoffReload>[0]['reloadPlan'];
}

export interface ContextInspectionTraceSectionInput {
  readonly timeline: RuntimePreparationTraceTimeline;
  readonly inspection: Parameters<typeof RuntimePreparationTrace.contextInspection>[0]['inspection'];
}

export interface ConfidenceTraceSectionInput {
  readonly timeline: RuntimePreparationTraceTimeline;
  readonly confidence: Parameters<typeof RuntimePreparationTrace.confidence>[0]['confidence'];
  readonly lowConfidenceAction?: Parameters<typeof RuntimePreparationTrace.lowConfidenceTransition>[0]['lowConfidenceAction'];
}

export interface DynamicWorkflowTraceSectionInput {
  readonly timeline: RuntimePreparationTraceTimeline;
  readonly plan?: Parameters<typeof RuntimePreparationTrace.dynamicWorkflowPreparation>[0]['plan'];
  readonly workflow?: Parameters<typeof RuntimePreparationTrace.dynamicWorkflowPreparation>[0]['workflow'];
  readonly capabilityCards: Parameters<typeof RuntimePreparationTrace.dynamicWorkflowPreparation>[0]['capabilityCards'];
}

export interface HandoffTraceSectionDependencies {
  readonly evaluateHandoffEvidenceGate: EvaluateHandoffEvidenceGate;
}

export interface GuardrailTraceSectionInput {
  readonly timeline: RuntimePreparationTraceTimeline;
  readonly guardrails: readonly Parameters<typeof RuntimePreparationTrace.guardrail>[0]['guardrail'][];
}

export interface HookDispatchTraceSectionInput {
  readonly timeline: RuntimePreparationTraceTimeline;
  readonly summaries: readonly Parameters<typeof RuntimePreparationTrace.hookDispatch>[0]['summary'][];
}

export class ContextAssemblyTraceSection implements PreparationTraceSection<ContextAssemblyTraceSectionInput> {
  record(input: ContextAssemblyTraceSectionInput): void {
    input.timeline.record(RuntimePreparationTrace.contextAssembly({ assemblyPlan: input.assemblyPlan }));
  }
}

export class HandoffTraceSection implements PreparationTraceSection<HandoffTraceSectionInput> {
  constructor(private readonly dependencies: HandoffTraceSectionDependencies) {}

  record(input: HandoffTraceSectionInput): void {
    RuntimePreparationHandoffTraceMaterial.fromOptionalPackage({
      handoffPackage: input.handoffPackage,
    }).select({
      absent: () => undefined,
      present: (handoffTraceMaterial) => {
        const handoffTraceSequence = handoffTraceMaterial.traceSequence();
        input.timeline.recordMany(handoffTraceSequence.openingItems());

        const evidenceGate = this.dependencies.evaluateHandoffEvidenceGate.conduct({
          runId: input.runId,
          requestRefId: input.requestRefId,
          handoffPackage: handoffTraceMaterial.packageSnapshot(),
          traces: input.timeline.evidenceTrail().traces(),
        });

        input.timeline.recordMany(handoffTraceSequence.completionItems({
          reloadRequests: evidenceGate.reloadRequests,
        }));
      },
    });
  }
}

export class DeferredReloadTraceSection implements PreparationTraceSection<DeferredReloadTraceSectionInput> {
  record(input: DeferredReloadTraceSectionInput): void {
    input.timeline.recordOptional(RuntimePreparationTrace.deferredHandoffReload({
      handoffPackage: input.handoffPackage,
      reloadPlan: input.reloadPlan,
    }));
  }
}

export class GuardrailTraceSection implements PreparationTraceSection<GuardrailTraceSectionInput> {
  record(input: GuardrailTraceSectionInput): void {
    for (const guardrail of input.guardrails) {
      input.timeline.record(RuntimePreparationTrace.guardrail({ guardrail }));
    }
  }
}

export class ContextInspectionTraceSection implements PreparationTraceSection<ContextInspectionTraceSectionInput> {
  record(input: ContextInspectionTraceSectionInput): void {
    input.timeline.record(RuntimePreparationTrace.contextInspection({ inspection: input.inspection }));
  }
}

export class ConfidenceTraceSection implements PreparationTraceSection<ConfidenceTraceSectionInput> {
  record(input: ConfidenceTraceSectionInput): void {
    input.timeline.record(RuntimePreparationTrace.confidence({
      confidence: input.confidence,
      lowConfidenceAction: input.lowConfidenceAction,
    }));
    input.timeline.recordOptional(RuntimePreparationTrace.lowConfidenceTransition({
      confidence: input.confidence,
      lowConfidenceAction: input.lowConfidenceAction,
    }));
  }
}

export class DynamicWorkflowTraceSection implements PreparationTraceSection<DynamicWorkflowTraceSectionInput> {
  record(input: DynamicWorkflowTraceSectionInput): void {
    input.timeline.recordOptional(RuntimePreparationTrace.dynamicWorkflowPreparation({
      plan: input.plan,
      workflow: input.workflow,
      capabilityCards: input.capabilityCards,
    }));
  }
}

export class HookDispatchTraceSection implements PreparationTraceSection<HookDispatchTraceSectionInput> {
  record(input: HookDispatchTraceSectionInput): void {
    for (const summary of input.summaries) {
      input.timeline.record(RuntimePreparationTrace.hookDispatch({ summary }));
    }
  }
}
