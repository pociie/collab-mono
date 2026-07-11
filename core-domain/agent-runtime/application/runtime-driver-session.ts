import type {
  AgentRuntimeDriverEvent,
  AgentRuntimeDriverExecutionInput,
  AgentRuntimeDriverResult,
  AgentRuntimeOutput,
  ExecutionSurface,
} from './ports/outbound/agent-runtime-driver.js';
import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from './ports/outbound/workflow-ai-client.js';
import {
  projectRuntimeTools,
  type RuntimeToolProjection,
  type RuntimeToolProjectionInput,
} from './runtime-tool-projection.js';
import {
  RuntimeDriverEventRecord,
  RuntimeDriverContinuationEvents,
  RuntimeDriverEventProjection,
  RuntimeDriverHandoffEvents,
  RuntimeDriverInitialEvents,
  RuntimeDriverSessionEventCollection,
  RuntimeDriverStreamCompletion,
} from '../domain/trace/index.js';
import {
  RuntimeAgentOutputRecord,
  RuntimeExecutionOutput,
} from '../domain/runtime-session/index.js';

export type RuntimeDriverSurface = ExecutionSurface;

export interface RuntimeDriverToolProjectionInput {
  readonly execution: AgentRuntimeDriverExecutionInput;
  readonly surface: RuntimeDriverSurface;
}

export interface RuntimeDriverToolProjector {
  project(input: RuntimeDriverToolProjectionInput): RuntimeToolProjection;
}

export class DefaultRuntimeDriverToolProjector implements RuntimeDriverToolProjector {
  constructor(
    private readonly projectionInputAssembler: RuntimeDriverToolProjectionInputAssembly =
      new DefaultRuntimeDriverToolProjectionInputAssembler(),
  ) {}

  project(input: RuntimeDriverToolProjectionInput): RuntimeToolProjection {
    return projectRuntimeTools(this.projectionInputAssembler.assemble(input));
  }
}

export interface RuntimeDriverToolProjectionInputAssembly {
  assemble(input: RuntimeDriverToolProjectionInput): RuntimeToolProjectionInput;
}

export class DefaultRuntimeDriverToolProjectionInputAssembler
implements RuntimeDriverToolProjectionInputAssembly {
  assemble(input: RuntimeDriverToolProjectionInput): RuntimeToolProjectionInput {
    return RuntimeDriverToolProjectionMaterial.from(input).projectionInput();
  }
}

class RuntimeDriverToolProjectionMaterial {
  private constructor(private readonly input: RuntimeDriverToolProjectionInput) {}

  static from(input: RuntimeDriverToolProjectionInput): RuntimeDriverToolProjectionMaterial {
    return new RuntimeDriverToolProjectionMaterial(input);
  }

  projectionInput(): RuntimeToolProjectionInput {
    return {
      surface: this.input.surface,
      assemblyPlan: this.input.execution.assemblyPlan,
      manifest: this.input.execution.manifest,
      toolPolicy: this.input.execution.toolPolicy,
      runtimeSandbox: this.input.execution.runtimeSandbox,
    };
  }
}

export function projectRuntimeDriverTools(
  input: AgentRuntimeDriverExecutionInput,
  surface: RuntimeDriverSurface,
  toolProjector: RuntimeDriverToolProjector = new DefaultRuntimeDriverToolProjector(),
): RuntimeToolProjection {
  return toolProjector.project({
    execution: input,
    surface,
  });
}

export interface RuntimeDriverSessionCollaborators {
  readonly toolProjector: RuntimeDriverToolProjector;
  readonly initialEventProjector: RuntimeDriverInitialEventProjector;
  readonly outputProjector: RuntimeDriverOutputProjector;
  readonly eventProjector: WorkflowAIEventRuntimeProjector;
  readonly resultCollector: RuntimeDriverResultCollector;
}

export function createDefaultRuntimeDriverSessionCollaborators(): RuntimeDriverSessionCollaborators {
  const outputProjector = new RuntimeDriverOutputProjector();
  return {
    toolProjector: new DefaultRuntimeDriverToolProjector(),
    initialEventProjector: new DefaultRuntimeDriverInitialEventProjector(),
    outputProjector,
    eventProjector: new DefaultWorkflowAIEventRuntimeProjector(outputProjector),
    resultCollector: new DefaultRuntimeDriverResultCollector(outputProjector),
  };
}

export interface RuntimeDriverInitialEventProjectionInput {
  readonly execution: AgentRuntimeDriverExecutionInput;
  readonly surface: RuntimeDriverSurface;
  readonly toolProjection: RuntimeToolProjection;
}

export interface RuntimeDriverInitialEventProjector {
  project(input: RuntimeDriverInitialEventProjectionInput): readonly AgentRuntimeDriverEvent[];
}

export class DefaultRuntimeDriverInitialEventProjector implements RuntimeDriverInitialEventProjector {
  project(input: RuntimeDriverInitialEventProjectionInput): readonly AgentRuntimeDriverEvent[] {
    const events: AgentRuntimeDriverEvent[] = [
      this.driverSelectedEvent(input.execution, input.surface),
      this.manifestEvent(input.execution),
      this.contextAssemblyEvent(input.execution),
      this.toolProjectionEvent(input.toolProjection),
      ...this.dynamicWorkflowEvents(input.execution),
      ...this.continuationEvents(input.execution),
      ...this.handoffEvents(input.execution),
    ];

    return RuntimeDriverInitialEvents.from(events).events() as readonly AgentRuntimeDriverEvent[];
  }

  private driverSelectedEvent(
    input: AgentRuntimeDriverExecutionInput,
    surface: RuntimeDriverSurface,
  ): AgentRuntimeDriverEvent {
    return {
      type: 'driver_selected',
      surface,
      reason: input.selection.reason,
    };
  }

  private manifestEvent(input: AgentRuntimeDriverExecutionInput): AgentRuntimeDriverEvent {
    return {
      type: 'runtime_manifest_snapshot',
      manifest: input.manifest,
    };
  }

  private contextAssemblyEvent(input: AgentRuntimeDriverExecutionInput): AgentRuntimeDriverEvent {
    return {
      type: 'context_assembly',
      assemblyPlan: input.assemblyPlan,
    };
  }

  private toolProjectionEvent(toolProjection: RuntimeToolProjection): AgentRuntimeDriverEvent {
    return {
      type: 'runtime_tools_projected',
      projection: toolProjection,
    };
  }

  private dynamicWorkflowEvents(input: AgentRuntimeDriverExecutionInput): readonly AgentRuntimeDriverEvent[] {
    if (!input.dynamicWorkflow) return [];
    const workflow = input.dynamicWorkflow;
    const events: AgentRuntimeDriverEvent[] = [{
      type: 'model_trace',
      label: 'dynamic_workflow_diagnostic',
      detail: {
        workflowPlanId: workflow.workflowPlanId,
        workflowId: workflow.id,
        status: workflow.status,
        nodeCount: workflow.nodes.length,
        edgeCount: workflow.edges.length,
        validationStatus: workflow.validation.status,
        findingCount: workflow.validation.findings.length,
      },
    }];
    const artifactDiagnostic = dynamicWorkflowArtifactDiagnostic(input);
    if (artifactDiagnostic) events.push(artifactDiagnostic);
    return events;
  }

  private continuationEvents(input: AgentRuntimeDriverExecutionInput): readonly AgentRuntimeDriverEvent[] {
    return RuntimeDriverContinuationEvents.from({
      continuationState: input.continuationState,
    }).events() as readonly AgentRuntimeDriverEvent[];
  }

  private handoffEvents(input: AgentRuntimeDriverExecutionInput): readonly AgentRuntimeDriverEvent[] {
    return RuntimeDriverHandoffEvents.from({
      handoffPackage: input.handoffPackage,
      handoffReloadPlan: input.handoffReloadPlan,
    }).events() as readonly AgentRuntimeDriverEvent[];
  }
}

function dynamicWorkflowArtifactDiagnostic(
  input: AgentRuntimeDriverExecutionInput,
): AgentRuntimeDriverEvent | undefined {
  const cards = input.dynamicWorkflowCapabilityCards ?? [];
  if (cards.length === 0) return undefined;
  const summary = cards.reduce((result, card) => {
    const skillRefs = card.skillRefs ?? [];
    return {
      capabilityCardCount: result.capabilityCardCount + 1,
      skillPackageRefCount: result.skillPackageRefCount + skillRefs.length,
      skillPackageDescriptorPathCount: result.skillPackageDescriptorPathCount
        + skillRefs.filter(ref => Boolean(ref.descriptorPath)).length,
      selectedSkillPackageRefCount: result.selectedSkillPackageRefCount
        + skillRefs.filter(ref => Boolean(ref.selection)).length,
    };
  }, {
    capabilityCardCount: 0,
    skillPackageRefCount: 0,
    skillPackageDescriptorPathCount: 0,
    selectedSkillPackageRefCount: 0,
  });

  if (summary.skillPackageRefCount === 0) return undefined;
  return {
    type: 'model_trace',
    label: 'artifact_skill_package_diagnostic',
    detail: {
      workflowPlanId: input.dynamicWorkflow?.workflowPlanId,
      workflowId: input.dynamicWorkflow?.id,
      ...summary,
      toolGrantPolicyDecision: 'not_selected',
      hookLoadingDecision: 'not_selected',
    },
  };
}

export function runtimeDriverInitialEvents(
  input: AgentRuntimeDriverExecutionInput,
  surface: RuntimeDriverSurface,
  toolProjection: RuntimeToolProjection,
  initialEventProjector: RuntimeDriverInitialEventProjector = new DefaultRuntimeDriverInitialEventProjector(),
): readonly AgentRuntimeDriverEvent[] {
  return initialEventProjector.project({
    execution: input,
    surface,
    toolProjection,
  });
}

export function runtimeOutputFromText(
  input: AgentRuntimeDriverExecutionInput,
  text: string,
  outputProjector: RuntimeDriverOutputProjector = new RuntimeDriverOutputProjector(),
): AgentRuntimeOutput {
  return outputProjector.fromText(input, text);
}

export function emptyRuntimeOutput(): AgentRuntimeOutput {
  return RuntimeAgentOutputRecord.emptyText().output();
}

export class RuntimeDriverOutputProjector {
  fromText(input: AgentRuntimeDriverExecutionInput, text: string): AgentRuntimeOutput {
    return RuntimeExecutionOutput.from(input.outputContract).outputFromText(text);
  }

  empty(): AgentRuntimeOutput {
    return emptyRuntimeOutput();
  }
}

export interface WorkflowAIEventRuntimeProjectionInput {
  readonly event: WorkflowAIStreamEvent;
  readonly execution: AgentRuntimeDriverExecutionInput;
}

export interface WorkflowAIEventRuntimeProjector {
  fromTraceEvent(event: WorkflowAITraceEvent): AgentRuntimeDriverEvent;
  fromStreamEvent(input: WorkflowAIEventRuntimeProjectionInput): AgentRuntimeDriverEvent | undefined;
}

export class DefaultWorkflowAIEventRuntimeProjector implements WorkflowAIEventRuntimeProjector {
  constructor(private readonly outputProjector: RuntimeDriverOutputProjector = new RuntimeDriverOutputProjector()) {}

  fromTraceEvent(event: WorkflowAITraceEvent): AgentRuntimeDriverEvent {
    return cloneRuntimeDriverEvent(
      RuntimeDriverEventProjection.fromTraceEvent(event) as AgentRuntimeDriverEvent,
    );
  }

  fromStreamEvent(input: WorkflowAIEventRuntimeProjectionInput): AgentRuntimeDriverEvent | undefined {
    const completion = RuntimeDriverStreamCompletion.fromEvent(input.event);
    const outputText = completion.outputText();
    const event = RuntimeDriverEventProjection.fromStreamEvent({
      event: input.event,
      providerId: input.execution.selection.modelProviderId,
      model: input.execution.selection.model,
      output: outputText !== undefined
        ? this.outputProjector.fromText(input.execution, outputText)
        : undefined,
    }) as AgentRuntimeDriverEvent | undefined;

    return event ? cloneRuntimeDriverEvent(event) : undefined;
  }
}

export function workflowAITraceEventToRuntimeEvent(
  event: WorkflowAITraceEvent,
  eventProjector: WorkflowAIEventRuntimeProjector = new DefaultWorkflowAIEventRuntimeProjector(),
): AgentRuntimeDriverEvent {
  return eventProjector.fromTraceEvent(event);
}

export function workflowAIStreamEventToRuntimeEvent(
  event: WorkflowAIStreamEvent,
  input: AgentRuntimeDriverExecutionInput,
  eventProjector: WorkflowAIEventRuntimeProjector = new DefaultWorkflowAIEventRuntimeProjector(),
): AgentRuntimeDriverEvent | undefined {
  return eventProjector.fromStreamEvent({
    event,
    execution: input,
  });
}

export interface RuntimeDriverResultCollectionInput {
  readonly runId: string;
  readonly surface: RuntimeDriverSurface;
  readonly events: AsyncIterable<AgentRuntimeDriverEvent>;
}

export interface RuntimeDriverResultCollector {
  collect(input: RuntimeDriverResultCollectionInput): Promise<AgentRuntimeDriverResult>;
}

export class DefaultRuntimeDriverResultCollector implements RuntimeDriverResultCollector {
  constructor(private readonly outputProjector: RuntimeDriverOutputProjector = new RuntimeDriverOutputProjector()) {}

  async collect(input: RuntimeDriverResultCollectionInput): Promise<AgentRuntimeDriverResult> {
    const collection = RuntimeDriverSessionEventCollection.empty<AgentRuntimeOutput, AgentRuntimeDriverEvent>();

    for await (const event of input.events) {
      collection.record(event);
    }

    return collection.sessionResult({
      runId: input.runId,
      surface: input.surface,
      defaultOutput: this.outputProjector.empty(),
    }).snapshot() as AgentRuntimeDriverResult;
  }
}

export async function collectRuntimeDriverResult(
  input: RuntimeDriverResultCollectionInput,
  resultCollector: RuntimeDriverResultCollector = new DefaultRuntimeDriverResultCollector(),
): Promise<AgentRuntimeDriverResult> {
  return resultCollector.collect(input);
}

const cloneRuntimeDriverEvent = (event: AgentRuntimeDriverEvent): AgentRuntimeDriverEvent =>
  RuntimeDriverEventRecord.from(event).event();
