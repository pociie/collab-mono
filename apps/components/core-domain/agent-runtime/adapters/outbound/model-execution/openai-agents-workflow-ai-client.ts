import {
  Agent,
  OpenAIProvider,
  Runner,
} from '@openai/agents';
import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIStreamEvent,
} from '../../../application/ports/outbound/workflow-ai-client.js';
import {
  runtimeFilesystemSandboxInstructions,
} from '../../../application/runtime-filesystem-sandbox.js';

export interface OpenAIAgentsWorkflowAIClientOptions {
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly model: string;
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
  if (raw.type === 'response.reasoning_summary_text.delta' && typeof raw.delta === 'string') return raw.delta;
  if (raw.type === 'content_block_delta' && typeof raw.delta === 'object' && raw.delta.type === 'thinking_delta') {
    return raw.delta.thinking;
  }
  return undefined;
}

export class OpenAIAgentsWorkflowAIClient implements WorkflowAIClient {
  private readonly provider: OpenAIProvider;

  constructor(private readonly options: OpenAIAgentsWorkflowAIClientOptions) {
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
    return new Agent({
      name: 'Collab Workflow AI Client',
      instructions: input?.system ?? 'You are a precise Collab runtime model.',
      handoffDescription: 'Single model call adapter for Collab runtime tasks.',
      model: input?.model ?? this.options.model,
    });
  }

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const schema = JSON.stringify(input.schema, null, 2);
    const sandbox = runtimeFilesystemSandboxInstructions(input.runtimeSandbox);
    const result = await this.runner().run(
      this.agent({ system: [input.system, sandbox].filter(Boolean).join('\n\n'), model: input.model ?? this.options.model }),
      [
        input.user,
        'Return only one valid JSON object matching this schema.',
        schema,
      ].join('\n\n'),
      { stream: false },
    );
    const output = result.finalOutput;
    return parseJsonObject<T>(typeof output === 'string' ? output : JSON.stringify(output ?? ''));
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const sandbox = runtimeFilesystemSandboxInstructions(input.runtimeSandbox);
    const result = await this.runner().run(
      this.agent({ system: [input.system, sandbox].filter(Boolean).join('\n\n'), model: input.model ?? this.options.model }),
      messagesToPrompt(input),
      { stream: false },
    );
    const output = result.finalOutput;
    return typeof output === 'string' ? output : JSON.stringify(output ?? '');
  }

  async *streamText(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent> {
    yield { type: 'started' };
    const stream = await this.runner().run(
      this.agent({
        system: [
          input.system,
          runtimeFilesystemSandboxInstructions(input.runtimeSandbox),
        ].filter(Boolean).join('\n\n'),
        model: input.model ?? this.options.model,
      }),
      messagesToPrompt(input),
      { stream: true },
    );
    let accumulated = '';
    for await (const event of stream) {
      if (event.type !== 'raw_model_stream_event') continue;
      const text = textDeltaFromRawEvent(event.data);
      if (text) {
        accumulated += text;
        yield { type: 'text_delta', text };
      }
      const reasoning = reasoningDeltaFromRawEvent(event.data);
      if (reasoning) yield { type: 'reasoning_summary_delta', text: reasoning };
    }
    const output = await stream.finalOutput;
    yield {
      type: 'completed',
      text: typeof output === 'string' ? output : accumulated || JSON.stringify(output ?? ''),
    };
  }
}
