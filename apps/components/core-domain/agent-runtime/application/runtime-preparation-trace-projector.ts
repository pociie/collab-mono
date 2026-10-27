import type {
  EvaluateHandoffEvidenceGate,
} from './ports/inbound/evaluate-handoff-evidence-gate.js';
import type {
  RuntimeExecutionPreparation,
  RuntimePreparationTraceItem,
} from './ports/inbound/prepare-runtime-execution.js';
import {
  RuntimePreparationTraceTimeline,
} from '../domain/trace/index.js';
import {
  ContextAssemblyTraceSection,
  type ContextAssemblyTraceSectionInput,
  ContextInspectionTraceSection,
  type ContextInspectionTraceSectionInput,
  ConfidenceTraceSection,
  type ConfidenceTraceSectionInput,
  DeferredReloadTraceSection,
  type DeferredReloadTraceSectionInput,
  DynamicWorkflowTraceSection,
  type DynamicWorkflowTraceSectionInput,
  type GuardrailTraceSectionInput,
  type HandoffTraceSectionInput,
  GuardrailTraceSection,
  HandoffTraceSection,
  type A2AReviewerLifecycleTraceSectionInput,
  A2AReviewerLifecycleTraceSection,
  type A2AReviewerWorkerSynthesisTraceSectionInput,
  A2AReviewerWorkerSynthesisTraceSection,
  type HookDispatchTraceSectionInput,
  HookDispatchTraceSection,
  type PhaseRequirementTraceSectionInput,
  PhaseRequirementTraceSection,
  type RequestExecutionExpressionShadowTraceSectionInput,
  RequestExecutionExpressionShadowTraceSection,
  type PreparationTraceSection,
} from './runtime-preparation-trace-section.js';

export interface RuntimePreparationTraceProjectorDependencies {
  readonly evaluateHandoffEvidenceGate: EvaluateHandoffEvidenceGate;
}

export interface RuntimePreparationTraceSections {
  readonly contextAssembly: PreparationTraceSection<ContextAssemblyTraceSectionInput>;
  readonly handoff: PreparationTraceSection<HandoffTraceSectionInput>;
  readonly deferredReload: PreparationTraceSection<DeferredReloadTraceSectionInput>;
  readonly guardrail: PreparationTraceSection<GuardrailTraceSectionInput>;
  readonly hookDispatch: PreparationTraceSection<HookDispatchTraceSectionInput>;
  readonly inspection: PreparationTraceSection<ContextInspectionTraceSectionInput>;
  readonly confidence: PreparationTraceSection<ConfidenceTraceSectionInput>;
  readonly dynamicWorkflow: PreparationTraceSection<DynamicWorkflowTraceSectionInput>;
  readonly phaseRequirement: PreparationTraceSection<PhaseRequirementTraceSectionInput>;
  readonly requestExecutionExpressionShadow: PreparationTraceSection<RequestExecutionExpressionShadowTraceSectionInput>;
  readonly a2aReviewerLifecycle: PreparationTraceSection<A2AReviewerLifecycleTraceSectionInput>;
  readonly a2aReviewerWorkerSynthesis: PreparationTraceSection<A2AReviewerWorkerSynthesisTraceSectionInput>;
}

export function createDefaultRuntimePreparationTraceSections(
  dependencies: RuntimePreparationTraceProjectorDependencies,
): RuntimePreparationTraceSections {
  return {
    contextAssembly: new ContextAssemblyTraceSection(),
    handoff: new HandoffTraceSection(dependencies),
    deferredReload: new DeferredReloadTraceSection(),
    guardrail: new GuardrailTraceSection(),
    hookDispatch: new HookDispatchTraceSection(),
    inspection: new ContextInspectionTraceSection(),
    confidence: new ConfidenceTraceSection(),
    dynamicWorkflow: new DynamicWorkflowTraceSection(),
    phaseRequirement: new PhaseRequirementTraceSection(),
    requestExecutionExpressionShadow: new RequestExecutionExpressionShadowTraceSection(),
    a2aReviewerLifecycle: new A2AReviewerLifecycleTraceSection(),
    a2aReviewerWorkerSynthesis: new A2AReviewerWorkerSynthesisTraceSection(),
  };
}

export function projectRuntimePreparationTrace(
  input: RuntimeExecutionPreparation,
  dependencies: RuntimePreparationTraceProjectorDependencies,
): RuntimePreparationTraceItem[] {
  return [...new DefaultRuntimePreparationTraceProjector(dependencies).project(input)];
}

export function createRuntimePreparationTraceProjector(
  dependencies: RuntimePreparationTraceProjectorDependencies,
): { project(input: RuntimeExecutionPreparation): readonly RuntimePreparationTraceItem[] } {
  return new DefaultRuntimePreparationTraceProjector(dependencies);
}

export class DefaultRuntimePreparationTraceProjector {
  private readonly sections: RuntimePreparationTraceSections;

  constructor(
    dependencies: RuntimePreparationTraceProjectorDependencies,
    sections: RuntimePreparationTraceSections = createDefaultRuntimePreparationTraceSections(dependencies),
  ) {
    this.sections = sections;
  }

  project(input: RuntimeExecutionPreparation): readonly RuntimePreparationTraceItem[] {
    const timeline = RuntimePreparationTraceTimeline.start();
    this.sections.contextAssembly.record({ timeline, assemblyPlan: input.assemblyPlan });
    this.recordHandoffSection(timeline, input);
    this.sections.deferredReload.record({
      timeline,
      handoffPackage: input.handoffPackage,
      reloadPlan: input.handoffReloadPlan,
    });
    this.sections.guardrail.record({ timeline, guardrails: input.guardrails });
    this.sections.hookDispatch.record({ timeline, summaries: input.hookDispatchSummaries });
    this.sections.inspection.record({ timeline, inspection: input.inspection });
    this.sections.confidence.record({
      timeline,
      confidence: input.confidence,
      lowConfidenceAction: input.lowConfidenceAction,
    });
    this.sections.dynamicWorkflow.record({
      timeline,
      plan: input.dynamicWorkflowPlan,
      workflow: input.dynamicWorkflow,
      capabilityCards: input.capabilityCards,
    });
    this.sections.phaseRequirement.record({
      timeline,
      phaseRequirements: input.phaseRequirements ?? [],
    });
    this.sections.requestExecutionExpressionShadow.record({
      timeline,
      shadow: input.requestExecutionExpressionShadow,
    });
    this.sections.a2aReviewerLifecycle.record({
      timeline,
      lifecycle: input.a2aReviewerLifecycle,
    });
    this.sections.a2aReviewerWorkerSynthesis.record({
      timeline,
      synthesis: input.a2aReviewerWorkerSynthesis,
    });
    return [...timeline.items()];
  }

  private recordHandoffSection(
    timeline: RuntimePreparationTraceTimeline,
    input: RuntimeExecutionPreparation,
  ): void {
    this.sections.handoff.record({
      timeline,
      runId: input.manifest.runId,
      requestRefId: input.assemblyPlan.requestRefId,
      handoffPackage: input.handoffPackage,
    });
  }

}
