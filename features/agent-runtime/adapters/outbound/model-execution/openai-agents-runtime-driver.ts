import {
  Agent,
  OpenAIProvider,
  Runner,
} from '@openai/agents';
import type {
  AgentRuntimeDriver,
  AgentRuntimeDriverCapabilities,
  AgentRuntimeDriverEvent,
  AgentRuntimeDriverExecutionInput,
  AgentRuntimeDriverResult,
} from '../../../application/ports/outbound/agent-runtime-driver.js';
import {
  runtimeFilesystemSandboxInstructions,
} from '../../../application/runtime-filesystem-sandbox.js';
import {
  runtimeToolProjectionInstructions,
} from '../../../application/runtime-tool-projection.js';
import {
  runtimeOutputContractOf,
} from '../../../domain/runtime-session/index.js';
import type {
  RuntimeToolProjection,
} from '../../../application/runtime-tool-projection.js';
import {
  DefaultRuntimeDriverInitialEventProjector,
  DefaultRuntimeDriverResultCollector,
  DefaultRuntimeDriverToolProjector,
  RuntimeDriverOutputProjector,
  type RuntimeDriverInitialEventProjector,
  type RuntimeDriverResultCollector,
  type RuntimeDriverToolProjector,
} from '../../../application/runtime-driver-session.js';

export interface OpenAIAgentsRuntimeDriverOptions {
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly initialEventProjector?: RuntimeDriverInitialEventProjector;
  readonly toolProjector?: RuntimeDriverToolProjector;
  readonly outputProjector?: RuntimeDriverOutputProjector;
  readonly resultCollector?: RuntimeDriverResultCollector;
}

const OPENAI_AGENTS_CAPABILITIES: AgentRuntimeDriverCapabilities = {
  nativeHandoff: true,
  nativeMcp: true,
  nativeGuardrails: true,
  dynamicWorkflow: true,
  structuredOutput: true,
  streaming: true,
};

function runtimeInstructions(
  input: AgentRuntimeDriverExecutionInput,
  toolProjection: RuntimeToolProjection,
): string {
  return [
    input.system,
    input.manifest.instructions,
    runtimeFilesystemSandboxInstructions(input.runtimeSandbox),
    runtimeToolProjectionInstructions(toolProjection),
    input.handoffPackage ? `Handoff package:\n${JSON.stringify(input.handoffPackage.summary, null, 2)}` : undefined,
    input.dynamicWorkflow ? `Dynamic workflow:\n${JSON.stringify(input.dynamicWorkflow.validation, null, 2)}` : undefined,
  ].filter(Boolean).join('\n\n');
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
    throw new Error('OpenAI Agents SDK runtime output did not contain a JSON object.');
  }
}

function textDeltaFromRawEvent(event: unknown): string | undefined {
  const raw = event as {
    type?: string;
    delta?: { type?: string; text?: string; thinking?: string };
  };
  if (raw.type === 'content_block_delta' && raw.delta?.text) return raw.delta.text;
  if (raw.type === 'response.output_text.delta') return (raw as { delta?: string }).delta;
  return undefined;
}

function reasoningDeltaFromRawEvent(event: unknown): string | undefined {
  const raw = event as {
    type?: string;
    delta?: { type?: string; thinking?: string };
  };
  if (raw.type === 'content_block_delta' && raw.delta?.type === 'thinking_delta') return raw.delta.thinking;
  if (raw.type === 'response.reasoning_summary_text.delta') return (raw as { delta?: string }).delta;
  return undefined;
}

export class OpenAIAgentsRuntimeDriver implements AgentRuntimeDriver {
  readonly surface = 'openai_agents_sdk' as const;
  readonly capabilities = OPENAI_AGENTS_CAPABILITIES;
  private readonly initialEventProjector: RuntimeDriverInitialEventProjector;
  private readonly toolProjector: RuntimeDriverToolProjector;
  private readonly outputProjector: RuntimeDriverOutputProjector;
  private readonly resultCollector: RuntimeDriverResultCollector;

  constructor(private readonly options: OpenAIAgentsRuntimeDriverOptions = {}) {
    this.outputProjector = options.outputProjector ?? new RuntimeDriverOutputProjector();
    this.toolProjector = options.toolProjector ?? new DefaultRuntimeDriverToolProjector();
    this.initialEventProjector = options.initialEventProjector ?? new DefaultRuntimeDriverInitialEventProjector();
    this.resultCollector = options.resultCollector ?? new DefaultRuntimeDriverResultCollector(this.outputProjector);
  }

  async *stream(input: AgentRuntimeDriverExecutionInput): AsyncIterable<AgentRuntimeDriverEvent> {
    const toolProjection = this.toolProjector.project({
      execution: input,
      surface: this.surface,
    });
    const outputContract = runtimeOutputContractOf(input.outputContract);
    for (const event of this.initialEventProjector.project({
      execution: input,
      surface: this.surface,
      toolProjection,
    })) yield event;
    yield {
      type: 'model_started',
      providerId: input.selection.modelProviderId,
      model: input.selection.model,
    };

    const agent = new Agent({
      name: input.selection.framework ?? 'OpenAI Agent',
      instructions: runtimeInstructions(input, toolProjection),
      handoffDescription: 'Collab runtime agent',
      model: input.selection.model,
    });
    const provider = new OpenAIProvider({
      apiKey: this.options.apiKey,
      baseURL: this.options.baseUrl,
      organization: this.options.organization,
    });
    const runner = new Runner({
      modelProvider: provider,
      tracingDisabled: true,
    });

    const outputRequirement = outputContract.requirement();
    if (outputRequirement.requiresStructuredGeneration()) {
      const result = await runner.run(agent, structuredPrompt(input), {
        stream: false,
        context: {
          requestRefId: input.requestRefId,
          runId: input.runId,
          manifestId: input.manifest.id,
          runtimeToolProjection: toolProjection,
        },
      });
      const rawOutput = result.finalOutput;
      const rawText = typeof rawOutput === 'string' ? rawOutput : JSON.stringify(rawOutput ?? '');
      yield {
        type: 'output_created',
        output: outputContract.outputFromStructuredValue(parseJsonObject(rawText)),
      };
      return;
    }

    const stream = await runner.run(agent, runtimePrompt(input), {
      stream: true,
      context: {
        requestRefId: input.requestRefId,
        runId: input.runId,
        manifestId: input.manifest.id,
        runtimeToolProjection: toolProjection,
      },
    });

    let accumulated = '';
    for await (const event of stream) {
      if (event.type === 'agent_updated_stream_event') {
        yield { type: 'model_trace', label: `agent:${event.agent.name}`, detail: event };
      } else if (event.type === 'run_item_stream_event') {
        if (event.name === 'tool_called') {
          const item = event.item as { rawItem?: { name?: string } };
          yield {
            type: 'tool_call',
            toolName: item.rawItem?.name ?? 'unknown',
            status: 'running',
            detail: event,
          };
        } else if (event.name === 'handoff_occurred') {
          yield { type: 'model_trace', label: 'handoff_occurred', detail: event };
        }
      } else if (event.type === 'raw_model_stream_event') {
        const text = textDeltaFromRawEvent(event.data);
        if (text) {
          accumulated += text;
          yield { type: 'text_delta', text };
        }
        const reasoning = reasoningDeltaFromRawEvent(event.data);
        if (reasoning) yield { type: 'reasoning_delta', text: reasoning };
      }
    }

    const finalOutput = await stream.finalOutput;
    const text = typeof finalOutput === 'string'
      ? finalOutput
      : accumulated || JSON.stringify(finalOutput ?? '');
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
