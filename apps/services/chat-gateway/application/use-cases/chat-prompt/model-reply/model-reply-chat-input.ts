import type {
  CollabAgentEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  ChatRuntimeAgentClaim,
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type {
  PromptRunContextRef,
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';
import {
  chatSystemPrompt,
  withContextRefs,
} from '../prompt-run/prompt-material/prompt-run-prompt-composition.js';

export interface ModelReplyChatInputOptions {
  readonly content: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly promptRunLookup: PromptRunLookup;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly effectiveAttachments?: readonly PromptRunPromptFileAttachment[];
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
}

export class ModelReplyChatInput {
  private constructor(
    readonly instruction: string,
    readonly system: string,
    readonly messages: readonly PromptRunPromptHistoryEntry[],
    readonly model: string | undefined,
    readonly reasoningEffort: WorkflowAIReasoningEffort | undefined,
    readonly attachments: readonly PromptRunPromptFileAttachment[] | undefined,
    readonly toolPolicy: WorkflowAIToolPolicy,
    readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy,
  ) {}

  static from(options: ModelReplyChatInputOptions): ModelReplyChatInput {
    const instruction = withContextRefs(
      options.content,
      options.contextRefs,
      options.promptRunLookup,
    );
    const claimedInstructions = options.runtimeClaim.agent?.agent.instructions
      ? `[Claimed Agent Instructions]\n${options.runtimeClaim.agent.agent.instructions}`
      : '';

    return new ModelReplyChatInput(
      instruction,
      [
        chatSystemPrompt(options.workspacePath),
        claimedInstructions,
      ].filter(Boolean).join('\n\n'),
      [...options.history, { role: 'user', content: instruction }],
      options.model,
      options.reasoningEffort,
      options.effectiveAttachments,
      options.toolPolicy,
      options.runtimeSandbox,
    );
  }

  legacyRequest() {
    return {
      system: this.system,
      messages: [...this.messages],
      model: this.model,
      reasoningEffort: this.reasoningEffort,
      attachments: this.attachments,
      toolPolicy: this.toolPolicy,
      runtimeSandbox: this.runtimeSandbox,
    };
  }
}
