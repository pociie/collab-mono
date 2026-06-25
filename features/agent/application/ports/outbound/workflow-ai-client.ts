export interface WorkflowAIClientInput {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  model?: string;
  provider?: string;
}

export interface WorkflowAIChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type WorkflowAIReasoningEffort = 'low' | 'medium' | 'high';
export type WorkflowAIToolExecutionProfile = 'strict' | 'guided' | 'loosePersonal';

export interface WorkflowAIContextAttachment {
  readonly path: string;
  readonly name: string;
  readonly content?: string;
}

export interface WorkflowAIToolPolicy {
  readonly executionProfile?: WorkflowAIToolExecutionProfile;
  readonly webSearch?: 'disabled' | 'allowed';
  readonly browserFetch?: 'disabled' | 'allowed';
  readonly fileRead?: 'disabled' | 'workspaceOnly' | 'allowedRoots';
  readonly shellCommand?: 'disabled' | 'readOnly' | 'allowed';
  readonly workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
  readonly providerNativeTools?: 'disabled' | 'allowed';
  readonly approvedRoots?: readonly string[];
  readonly blockedPatterns?: readonly string[];
}

export interface WorkflowAIChatInput {
  system?: string;
  messages: WorkflowAIChatMessage[];
  model?: string;
  /** Vendor-specific reasoning depth hint. Ignored by providers without an equivalent (e.g. Ollama). */
  reasoningEffort?: WorkflowAIReasoningEffort;
  /** Local file paths readable by the agent runtime process. */
  attachments?: readonly WorkflowAIContextAttachment[];
  /** Tool capability policy interpreted by the agent runtime adapter. */
  toolPolicy?: WorkflowAIToolPolicy;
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

export interface WorkflowAIClient {
  generateStructured<T>(input: WorkflowAIClientInput): Promise<T>;
  generateText(input: WorkflowAIChatInput): Promise<string>;
  streamText?(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent>;
}
