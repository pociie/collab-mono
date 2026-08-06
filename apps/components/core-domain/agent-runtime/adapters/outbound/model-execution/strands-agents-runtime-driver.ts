import { Agent } from '@strands-agents/sdk';
import { OpenAIModel } from '@strands-agents/sdk/models/openai';
import type { AgentStreamEvent } from '@strands-agents/sdk';
import type {
  AgentRuntimeDriver,
  AgentRuntimeDriverCapabilities,
  AgentRuntimeDriverEvent,
  AgentRuntimeDriverExecutionInput,
  AgentRuntimeDriverResult,
} from '../../../application/ports/outbound/agent-runtime-driver.js';
import { runtimeFilesystemSandboxInstructions } from '../../../application/runtime-filesystem-sandbox.js';
import { runtimeToolProjectionInstructions } from '../../../application/runtime-tool-projection.js';
import { runtimeOutputContractOf } from '../../../domain/runtime-session/index.js';
import type { RuntimeToolProjection } from '../../../application/runtime-tool-projection.js';
import {
  DefaultRuntimeDriverInitialEventProjector,
  DefaultRuntimeDriverResultCollector,
  DefaultRuntimeDriverToolProjector,
  RuntimeDriverOutputProjector,
  type RuntimeDriverInitialEventProjector,
  type RuntimeDriverResultCollector,
  type RuntimeDriverToolProjector,
} from '../../../application/runtime-driver-session.js';
import { nextRuntimeDriverEventOrCancelled } from '../../../application/runtime-driver-event-admission.js';
import { requireProviderHostReady } from '../../../application/model-execution/provider-host-enforcement.js';
import {
  StrictProviderHostMechanismAttestation,
  type ProviderHostMechanismAttestation,
} from './provider-host-mechanism-attestation.js';

export interface StrandsAgentsRuntimeDriverOptions {
  readonly providerKind?: 'anthropic' | 'openai' | 'ollama';
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly initialEventProjector?: RuntimeDriverInitialEventProjector;
  readonly toolProjector?: RuntimeDriverToolProjector;
  readonly outputProjector?: RuntimeDriverOutputProjector;
  readonly resultCollector?: RuntimeDriverResultCollector;
  readonly providerHostAttestation?: ProviderHostMechanismAttestation;
}

const STRANDS_CAPABILITIES: AgentRuntimeDriverCapabilities = {
  nativeHandoff: true,
  nativeMcp: true,
  nativeGuardrails: true,
  dynamicWorkflow: true,
  structuredOutput: true,
  streaming: true,
};

function systemPrompt(
  input: AgentRuntimeDriverExecutionInput,
  toolProjection: RuntimeToolProjection,
): string {
  return [
    input.system,
    input.manifest.instructions,
    runtimeFilesystemSandboxInstructions(input.runtimeSandbox),
    runtimeToolProjectionInstructions(toolProjection),
    input.handoffPackage
      ? `Handoff package:\n${JSON.stringify(input.handoffPackage.summary, null, 2)}`
      : undefined,
    input.dynamicWorkflow
      ? `Dynamic workflow:\n${JSON.stringify(input.dynamicWorkflow.validation, null, 2)}`
      : undefined,
  ]
    .filter(Boolean)
    .join('\n\n');
}

function runtimePrompt(input: AgentRuntimeDriverExecutionInput): string {
  const history = input.history
    .map(message => `${message.role.toUpperCase()}: ${message.content}`)
    .join('\n\n');
  return [history, `USER: ${input.instruction}`].filter(Boolean).join('\n\n');
}

function structuredPrompt(input: AgentRuntimeDriverExecutionInput): string {
  return runtimeOutputContractOf(input.outputContract).promptFor(runtimePrompt(input));
}

function parseJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
    if (fenced) return JSON.parse(fenced.trim());
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new Error('Strands SDK runtime output did not contain a JSON object.');
  }
}

function modelFor(
  input: AgentRuntimeDriverExecutionInput,
  options: StrandsAgentsRuntimeDriverOptions,
) {
  if (options.providerKind === 'openai') {
    return new OpenAIModel({
      modelId: input.selection.model,
      apiKey: options.apiKey,
      clientConfig: options.baseUrl ? { baseURL: options.baseUrl } : undefined,
    });
  }
  return input.selection.model;
}

function projectStrandsEvent(event: AgentStreamEvent): AgentRuntimeDriverEvent | undefined {
  const typed = event as {
    type?: string;
    agent?: { name?: string };
    event?: { delta?: { text?: string; thinking?: string }; type?: string };
    toolUse?: { name?: string };
    result?: { status?: string };
  };

  if (typed.type === 'modelStreamUpdateEvent') {
    if (typed.event?.delta?.text) return { type: 'text_delta', text: typed.event.delta.text };
    if (typed.event?.delta?.thinking)
      return { type: 'reasoning_delta', text: typed.event.delta.thinking };
  }

  if (typed.type === 'toolResultEvent') {
    return {
      type: 'tool_call',
      toolName: typed.toolUse?.name ?? 'unknown',
      status: typed.result?.status === 'error' ? 'failed' : 'success',
      detail: event,
    };
  }

  if (typed.type === 'beforeToolCallEvent') {
    return {
      type: 'tool_call',
      toolName: typed.toolUse?.name ?? 'unknown',
      status: 'running',
      detail: event,
    };
  }

  if (typed.type === 'afterInvocationEvent') {
    return {
      type: 'model_trace',
      label: `agent:${typed.agent?.name ?? 'unknown'}`,
      detail: event,
    };
  }

  return undefined;
}

export class StrandsAgentsRuntimeDriver implements AgentRuntimeDriver {
  readonly surface = 'strands_agents_sdk' as const;
  readonly capabilities = STRANDS_CAPABILITIES;
  private readonly initialEventProjector: RuntimeDriverInitialEventProjector;
  private readonly toolProjector: RuntimeDriverToolProjector;
  private readonly outputProjector: RuntimeDriverOutputProjector;
  private readonly resultCollector: RuntimeDriverResultCollector;
  private readonly providerHostAttestation: ProviderHostMechanismAttestation;

  constructor(private readonly options: StrandsAgentsRuntimeDriverOptions = {}) {
    this.outputProjector = options.outputProjector ?? new RuntimeDriverOutputProjector();
    this.toolProjector = options.toolProjector ?? new DefaultRuntimeDriverToolProjector();
    this.initialEventProjector =
      options.initialEventProjector ?? new DefaultRuntimeDriverInitialEventProjector();
    this.resultCollector =
      options.resultCollector ?? new DefaultRuntimeDriverResultCollector(this.outputProjector);
    this.providerHostAttestation =
      options.providerHostAttestation ?? new StrictProviderHostMechanismAttestation();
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
    if (input.cancellationSignal?.aborted) return;
    yield {
      type: 'model_started',
      providerId: input.selection.modelProviderId,
      model: input.selection.model,
    };

    requireProviderHostReady(
      this.providerHostAttestation.attestStrandsAgents(),
      'strands_agents_sdk',
    );
    const agent = new Agent({
      id: input.runId,
      name: 'Strands Agent',
      description: 'Collab runtime agent',
      model: modelFor(input, this.options),
      tools: [],
      systemPrompt: systemPrompt(input, toolProjection),
      printer: false,
      appState: {
        requestRefId: input.requestRefId,
        runId: input.runId,
        manifestId: input.manifest.id,
        runtimeToolProjectionJson: JSON.stringify(toolProjection),
      },
    });

    const outputRequirement = outputContract.requirement();
    const generator = agent.stream(
      outputRequirement.requiresStructuredGeneration()
        ? structuredPrompt(input)
        : runtimePrompt(input),
      { cancelSignal: input.cancellationSignal },
    );
    let accumulated = '';
    let next = await nextRuntimeDriverEventOrCancelled(generator, input.cancellationSignal);
    while (next && !next.done) {
      if (input.cancellationSignal?.aborted) return;
      const projected = projectStrandsEvent(next.value);
      if (projected) {
        if (projected.type === 'text_delta') accumulated += projected.text;
        yield projected;
      }
      next = await nextRuntimeDriverEventOrCancelled(generator, input.cancellationSignal);
    }

    if (!next || input.cancellationSignal?.aborted) return;

    const text = next.value?.toString() ?? accumulated;
    if (outputRequirement.requiresStructuredGeneration()) {
      yield {
        type: 'output_created',
        output: outputContract.outputFromStructuredValue(parseJsonObject(text)),
      };
      return;
    }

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
