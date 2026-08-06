import type {
  AgentRuntimeDriver,
  AgentRuntimeDriverCapabilities,
  AgentRuntimeDriverEvent,
  AgentRuntimeDriverExecutionInput,
  AgentRuntimeDriverResult,
} from '../../../application/ports/outbound/agent-runtime-driver.js';
import type { WorkflowAIClient } from '../../../application/ports/outbound/workflow-ai-client.js';
import { runtimeToolProjectionInstructions } from '../../../application/runtime-tool-projection.js';
import { runtimeOutputContractOf } from '../../../domain/runtime-session/index.js';
import type { RuntimeToolProjection } from '../../../application/runtime-tool-projection.js';
import {
  DefaultRuntimeDriverInitialEventProjector,
  DefaultRuntimeDriverResultCollector,
  DefaultRuntimeDriverToolProjector,
  DefaultWorkflowAIEventRuntimeProjector,
  RuntimeDriverOutputProjector,
  type RuntimeDriverInitialEventProjector,
  type RuntimeDriverResultCollector,
  type RuntimeDriverToolProjector,
  type WorkflowAIEventRuntimeProjector,
} from '../../../application/runtime-driver-session.js';
import { nextRuntimeDriverEventOrCancelled } from '../../../application/runtime-driver-event-admission.js';

export interface LocalCliAgentRuntimeDriverOptions {
  readonly client: WorkflowAIClient;
  readonly initialEventProjector?: RuntimeDriverInitialEventProjector;
  readonly toolProjector?: RuntimeDriverToolProjector;
  readonly eventProjector?: WorkflowAIEventRuntimeProjector;
  readonly outputProjector?: RuntimeDriverOutputProjector;
  readonly resultCollector?: RuntimeDriverResultCollector;
}

const LOCAL_CLI_CAPABILITIES: AgentRuntimeDriverCapabilities = {
  nativeHandoff: false,
  nativeMcp: false,
  nativeGuardrails: false,
  dynamicWorkflow: true,
  structuredOutput: true,
  streaming: true,
};

function runtimeSystemPrompt(
  input: AgentRuntimeDriverExecutionInput,
  toolProjection: RuntimeToolProjection,
): string {
  return [input.system, runtimeToolProjectionInstructions(toolProjection)]
    .filter(Boolean)
    .join('\n\n');
}

export class LocalCliAgentRuntimeDriver implements AgentRuntimeDriver {
  readonly surface = 'local_cli' as const;
  readonly capabilities = LOCAL_CLI_CAPABILITIES;
  private readonly initialEventProjector: RuntimeDriverInitialEventProjector;
  private readonly toolProjector: RuntimeDriverToolProjector;
  private readonly eventProjector: WorkflowAIEventRuntimeProjector;
  private readonly outputProjector: RuntimeDriverOutputProjector;
  private readonly resultCollector: RuntimeDriverResultCollector;

  constructor(private readonly options: LocalCliAgentRuntimeDriverOptions) {
    this.outputProjector = options.outputProjector ?? new RuntimeDriverOutputProjector();
    this.toolProjector = options.toolProjector ?? new DefaultRuntimeDriverToolProjector();
    this.initialEventProjector =
      options.initialEventProjector ?? new DefaultRuntimeDriverInitialEventProjector();
    this.eventProjector =
      options.eventProjector ?? new DefaultWorkflowAIEventRuntimeProjector(this.outputProjector);
    this.resultCollector =
      options.resultCollector ?? new DefaultRuntimeDriverResultCollector(this.outputProjector);
  }

  async *stream(input: AgentRuntimeDriverExecutionInput): AsyncIterable<AgentRuntimeDriverEvent> {
    if (input.cancellationSignal?.aborted) return;
    const toolProjection = this.toolProjector.project({
      execution: input,
      surface: this.surface,
    });
    const outputContract = runtimeOutputContractOf(input.outputContract);
    for (const event of this.initialEventProjector.project({
      execution: input,
      surface: this.surface,
      toolProjection,
    })) {
      if (input.cancellationSignal?.aborted) return;
      yield event;
    }

    const outputRequirement = outputContract.requirement();
    if (outputRequirement.requiresStructuredGeneration()) {
      yield {
        type: 'model_started',
        providerId: input.selection.modelProviderId,
        model: input.selection.model,
      };
      const structuredOutput = outputContract.structuredOutput();
      const structuredInput = {
        system: runtimeSystemPrompt(input, toolProjection),
        user: input.instruction,
        schema: structuredOutput?.schema ?? {},
        provider: input.selection.modelProviderId,
        model: input.selection.model,
        runtimeSandbox: input.runtimeSandbox,
        cancellationSignal: input.cancellationSignal,
      };
      const value = await this.options.client.generateStructured(structuredInput);
      if (input.cancellationSignal?.aborted) return;
      yield {
        type: 'output_created',
        output: outputContract.outputFromStructuredValue(value),
      };
      return;
    }

    const chatInput = {
      system: runtimeSystemPrompt(input, toolProjection),
      messages:
        input.history.length > 0
          ? [...input.history]
          : [{ role: 'user' as const, content: input.instruction }],
      model: input.selection.model,
      reasoningEffort: input.selection.reasoningEffort,
      toolPolicy: input.toolPolicy,
      runtimeSandbox: input.runtimeSandbox,
      cancellationSignal: input.cancellationSignal,
    };

    if (this.options.client.streamText) {
      const iterator = this.options.client.streamText(chatInput)[Symbol.asyncIterator]();
      while (true) {
        const next = await nextRuntimeDriverEventOrCancelled(iterator, input.cancellationSignal);
        if (!next || next.done) return;
        if (input.cancellationSignal?.aborted) return;
        const event = next.value;
        const driverEvent = this.eventProjector.fromStreamEvent({
          event,
          execution: input,
        });
        if (driverEvent) yield driverEvent;
      }
    }

    if (input.cancellationSignal?.aborted) return;
    yield {
      type: 'model_started',
      providerId: input.selection.modelProviderId,
      model: input.selection.model,
    };
    const text = await this.options.client.generateText(chatInput);
    if (input.cancellationSignal?.aborted) return;
    yield {
      type: 'text_delta',
      text,
    };
    if (input.cancellationSignal?.aborted) return;
    yield {
      type: 'output_created',
      output: this.outputProjector.fromText(input, text),
    };
  }

  async run(input: AgentRuntimeDriverExecutionInput): Promise<AgentRuntimeDriverResult> {
    return this.resultCollector.collect({
      runId: input.runId,
      surface: this.surface,
      events: this.stream(input),
    });
  }
}
