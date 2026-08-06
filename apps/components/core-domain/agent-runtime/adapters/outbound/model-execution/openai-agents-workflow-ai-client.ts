import { Agent, OpenAIProvider, Runner } from '@openai/agents';
import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIReasoningEffort,
  WorkflowAIStreamEvent,
} from '../../../application/ports/outbound/workflow-ai-client.js';
import { workflowAICancellationSignal } from '../../../application/ports/outbound/workflow-ai-client.js';
import {
  nextRuntimeDriverEventOrCancelled,
  throwIfRuntimeDriverCancelled,
} from '../../../application/runtime-driver-event-admission.js';
import { runtimeFilesystemSandboxInstructions } from '../../../application/runtime-filesystem-sandbox.js';
import { requireProviderHostReady } from '../../../application/model-execution/provider-host-enforcement.js';
import {
  StrictProviderHostMechanismAttestation,
  type ProviderHostMechanismAttestation,
} from './provider-host-mechanism-attestation.js';

export interface OpenAIAgentsWorkflowAIClientOptions {
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly model: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly providerHostAttestation?: ProviderHostMechanismAttestation;
}

function parseJsonObject<T>(raw: string): T {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
    if (fenced) return JSON.parse(fenced.trim()) as T;
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1)) as T;
    throw new Error('OpenAI Agents SDK 응답에서 JSON 객체를 찾지 못했습니다.');
  }
}

function messagesToPrompt(input: WorkflowAIChatInput): string {
  return input.messages
    .map(message => `${message.role.toUpperCase()}: ${message.content}`)
    .join('\n\n');
}

function textDeltaFromRawEvent(event: unknown): string | undefined {
  const raw = event as {
    type?: string;
    delta?: string | { type?: string; text?: string };
  };
  if (raw.type === 'response.output_text.delta' && typeof raw.delta === 'string') return raw.delta;
  if (raw.type === 'content_block_delta' && typeof raw.delta === 'object') return raw.delta.text;
  return undefined;
}

function reasoningDeltaFromRawEvent(event: unknown): string | undefined {
  const raw = event as {
    type?: string;
    delta?: string | { type?: string; thinking?: string };
  };
  if (raw.type === 'response.reasoning_summary_text.delta' && typeof raw.delta === 'string')
    return raw.delta;
  if (
    raw.type === 'content_block_delta' &&
    typeof raw.delta === 'object' &&
    raw.delta.type === 'thinking_delta'
  ) {
    return raw.delta.thinking;
  }
  return undefined;
}

export class OpenAIAgentsWorkflowAIClient implements WorkflowAIClient {
  private readonly provider: OpenAIProvider;
  private readonly providerHostAttestation: ProviderHostMechanismAttestation;

  constructor(private readonly options: OpenAIAgentsWorkflowAIClientOptions) {
    this.providerHostAttestation =
      options.providerHostAttestation ?? new StrictProviderHostMechanismAttestation();
    requireProviderHostReady(
      this.providerHostAttestation.attestOpenAIAgents(),
      'openai_agents_sdk',
    );
    this.provider = new OpenAIProvider({
      apiKey: options.apiKey,
      baseURL: options.baseUrl,
      organization: options.organization,
    });
  }

  private runner(): Runner {
    return new Runner({
      modelProvider: this.provider,
      tracingDisabled: true,
    });
  }

  private agent(input?: { system?: string; model?: string }): Agent {
    requireProviderHostReady(
      this.providerHostAttestation.attestOpenAIAgents(),
      'openai_agents_sdk',
    );
    return new Agent({
      name: 'Collab Workflow AI Client',
      instructions: input?.system ?? 'You are a precise Collab runtime model.',
      handoffDescription: 'Single model call adapter for Collab runtime tasks.',
      model: input?.model ?? this.options.model,
      tools: [],
      mcpServers: [],
      handoffs: [],
      ...(this.options.reasoningEffort === undefined
        ? {}
        : {
            modelSettings: {
              reasoning: { effort: this.options.reasoningEffort },
            },
          }),
    });
  }

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const cancellationSignal = workflowAICancellationSignal(input);
    throwIfRuntimeDriverCancelled(cancellationSignal);
    const schema = JSON.stringify(input.schema, null, 2);
    const sandbox = runtimeFilesystemSandboxInstructions(input.runtimeSandbox);
    const result = await this.runner().run(
      this.agent({
        system: [input.system, sandbox].filter(Boolean).join('\n\n'),
        model: input.model ?? this.options.model,
      }),
      [input.user, 'Return only one valid JSON object matching this schema.', schema].join('\n\n'),
      { stream: false, signal: cancellationSignal, maxTurns: 1 },
    );
    throwIfRuntimeDriverCancelled(cancellationSignal);
    const output = result.finalOutput;
    return parseJsonObject<T>(typeof output === 'string' ? output : JSON.stringify(output ?? ''));
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const cancellationSignal = workflowAICancellationSignal(input);
    throwIfRuntimeDriverCancelled(cancellationSignal);
    const sandbox = runtimeFilesystemSandboxInstructions(input.runtimeSandbox);
    const result = await this.runner().run(
      this.agent({
        system: [input.system, sandbox].filter(Boolean).join('\n\n'),
        model: input.model ?? this.options.model,
      }),
      messagesToPrompt(input),
      { stream: false, signal: cancellationSignal, maxTurns: 1 },
    );
    throwIfRuntimeDriverCancelled(cancellationSignal);
    const output = result.finalOutput;
    return typeof output === 'string' ? output : JSON.stringify(output ?? '');
  }

  async *streamText(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent> {
    const cancellationSignal = workflowAICancellationSignal(input);
    if (cancellationSignal?.aborted) return;
    yield { type: 'started' };
    const stream = await this.runner().run(
      this.agent({
        system: [input.system, runtimeFilesystemSandboxInstructions(input.runtimeSandbox)]
          .filter(Boolean)
          .join('\n\n'),
        model: input.model ?? this.options.model,
      }),
      messagesToPrompt(input),
      { stream: true, signal: cancellationSignal, maxTurns: 1 },
    );
    let accumulated = '';
    const iterator = stream[Symbol.asyncIterator]();
    while (true) {
      const next = await nextRuntimeDriverEventOrCancelled(iterator, cancellationSignal);
      if (!next || next.done) break;
      if (cancellationSignal?.aborted) return;
      const event = next.value;
      if (event.type !== 'raw_model_stream_event') continue;
      const text = textDeltaFromRawEvent(event.data);
      if (text) {
        accumulated += text;
        yield { type: 'text_delta', text };
      }
      const reasoning = reasoningDeltaFromRawEvent(event.data);
      if (reasoning) yield { type: 'reasoning_summary_delta', text: reasoning };
    }
    if (cancellationSignal?.aborted) return;
    const output = await stream.finalOutput;
    if (cancellationSignal?.aborted) return;
    yield {
      type: 'completed',
      text: typeof output === 'string' ? output : accumulated || JSON.stringify(output ?? ''),
    };
  }
}
