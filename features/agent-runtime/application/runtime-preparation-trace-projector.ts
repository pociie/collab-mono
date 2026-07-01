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
  type HookDispatchTraceSectionInput,
  HookDispatchTraceSection,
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
