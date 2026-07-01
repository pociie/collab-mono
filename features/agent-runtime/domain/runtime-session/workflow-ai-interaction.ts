import type {
  RuntimeFilesystemSandboxPolicy,
} from '../tooling/index.js';
import type {
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from './chat-runtime-policy.js';

export interface WorkflowAIClientInput {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  model?: string;
  provider?: string;
  runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
}

export interface WorkflowAIChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface WorkflowAIContextAttachment {
  readonly path: string;
  readonly name: string;
  readonly content?: string;
}

export interface WorkflowAIChatInput {
  system?: string;
  messages: WorkflowAIChatMessage[];
  model?: string;
  /** Vendor-specific reasoning depth hint. Ignored by providers without an equivalent. */
  reasoningEffort?: WorkflowAIReasoningEffort;
  /** Local file paths readable by the agent runtime process. */
  attachments?: readonly WorkflowAIContextAttachment[];
  /** Tool capability policy interpreted by the agent runtime adapter. */
  toolPolicy?: WorkflowAIToolPolicy;
  /** Filesystem boundary materialized from workspace scope, artifact policy, and tool policy. */
  runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
}

export class WorkflowAIChatTranscript {
  private constructor(private readonly messagesValue: readonly WorkflowAIChatMessage[]) {}

  static from(messages: readonly WorkflowAIChatMessage[]): WorkflowAIChatTranscript {
    return new WorkflowAIChatTranscript(messages.map(cloneChatMessage));
  }

  withUserContext(context: string): WorkflowAIChatTranscript {
    if (!context) return WorkflowAIChatTranscript.from(this.messagesValue);
    return WorkflowAIChatTranscript.from(
      WorkflowAIUserMessageCursor.from(this.messagesValue).appendContext(context),
    );
  }

  messages(): WorkflowAIChatMessage[] {
    return this.messagesValue.map(cloneChatMessage);
  }

  latestUserContent(): string {
    return WorkflowAIUserMessageCursor.from(this.messagesValue).latestContent();
  }
}

export class WorkflowAIUserMessageCursor {
  private constructor(private readonly messagesValue: readonly WorkflowAIChatMessage[]) {}

  static from(messages: readonly WorkflowAIChatMessage[]): WorkflowAIUserMessageCursor {
    return new WorkflowAIUserMessageCursor(messages.map(cloneChatMessage));
  }

  hasUserMessage(): boolean {
    return this.lastIndex() >= 0;
  }

  latestContent(): string {
    const index = this.lastIndex();
    return index >= 0 ? this.messagesValue[index]?.content ?? '' : '';
  }

  appendContext(context: string): readonly WorkflowAIChatMessage[] {
    const targetIndex = this.lastIndex();
    if (targetIndex < 0) {
      return [
        ...this.messages(),
        { role: 'user', content: context },
      ];
    }

    return this.messagesValue.map((message, index) =>
      index === targetIndex
        ? { ...message, content: `${message.content}\n\n${context}` }
        : cloneChatMessage(message),
    );
  }

  messages(): readonly WorkflowAIChatMessage[] {
    return this.messagesValue.map(cloneChatMessage);
  }

  private lastIndex(): number {
    for (let index = this.messagesValue.length - 1; index >= 0; index -= 1) {
      if (this.messagesValue[index]?.role === 'user') return index;
    }
    return -1;
  }
}

export type WorkflowAITraceEvent =
  | {
      readonly type: 'step';
      readonly label: string;
      readonly content?: string;
    }
  | {
      readonly type: 'tool';
      readonly toolName: string;
      readonly status: 'running' | 'success' | 'failed';
      readonly summary?: string;
    }
  | {
      readonly type: 'file';
      readonly action: 'explored' | 'edited';
      readonly count: number;
      readonly paths?: readonly string[];
    }
  | {
      readonly type: 'web';
      readonly action: 'fetched' | 'rendered';
      readonly url: string;
      readonly status: string;
    }
  | {
      readonly type: 'terminal';
      readonly command: string;
      readonly cwd?: string;
      readonly status: 'blocked' | 'running' | 'success' | 'failed';
      readonly stdout?: string;
      readonly stderr?: string;
      readonly exitCode?: number;
      readonly policy?: 'disabled' | 'readOnly' | 'allowed';
    };

export type WorkflowAIStreamEvent =
  | { readonly type: 'started' }
  | { readonly type: 'reasoning_summary_delta'; readonly text: string }
  | { readonly type: 'trace_event'; readonly event: WorkflowAITraceEvent }
  | { readonly type: 'text_delta'; readonly text: string }
  | { readonly type: 'completed'; readonly text: string };

export class WorkflowAITextReply {
  private constructor(private readonly textValue: string) {}

  static from(text: string): WorkflowAITextReply {
    return new WorkflowAITextReply(text);
  }

  text(): string {
    return this.textValue;
  }

  textDeltas(input?: {
    readonly maxChunkLength?: number;
  }): readonly string[] {
    return WorkflowAITextReplyChunks.from({
      text: this.textValue,
      maxChunkLength: input?.maxChunkLength,
    }).deltas();
  }

  streamEvents(input?: {
    readonly maxChunkLength?: number;
  }): readonly WorkflowAIStreamEvent[] {
    return [
      { type: 'started' },
      ...this.textDeltas(input).map(text => ({ type: 'text_delta' as const, text })),
      { type: 'completed', text: this.textValue },
    ];
  }
}

export class WorkflowAITextReplyChunks {
  private static readonly defaultMaxChunkLength = 180;

  private constructor(
    private readonly textValue: string,
    private readonly maxChunkLengthValue: number,
  ) {}

  static from(input: {
    readonly text: string;
    readonly maxChunkLength?: number;
  }): WorkflowAITextReplyChunks {
    return new WorkflowAITextReplyChunks(
      input.text,
      input.maxChunkLength ?? WorkflowAITextReplyChunks.defaultMaxChunkLength,
    );
  }

  deltas(): readonly string[] {
    return this.textValue.match(this.chunkPattern()) ?? [this.textValue];
  }

  private chunkPattern(): RegExp {
    return new RegExp(`[\\s\\S]{1,${this.maxChunkLengthValue}}`, 'g');
  }
}

export interface WorkflowAIClient {
  generateStructured<T>(input: WorkflowAIClientInput): Promise<T>;
  generateText(input: WorkflowAIChatInput): Promise<string>;
  streamText?(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent>;
}

function cloneChatMessage(message: WorkflowAIChatMessage): WorkflowAIChatMessage {
  return { ...message };
}
