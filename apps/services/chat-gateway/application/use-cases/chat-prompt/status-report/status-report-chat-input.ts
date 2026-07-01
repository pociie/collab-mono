import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import {
  chatSystemPrompt,
  statusReportPrompt,
} from '../prompt-run/prompt-material/prompt-run-prompt-composition.js';
import {
  PromptRunStatusReport,
  type PromptRunPublicStatusViewSnapshot,
} from '../../../../domain/prompt-run/index.js';

export interface StatusReportChatInputOptions {
  readonly publicStatusView: PromptRunPublicStatusViewSnapshot;
  readonly workspacePath?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
}

export class StatusReportChatInput {
  private constructor(
    readonly instruction: string,
    readonly system: string,
    readonly messages: readonly { role: 'user'; content: string }[],
    readonly model: string | undefined,
    readonly reasoningEffort: WorkflowAIReasoningEffort | undefined,
    readonly toolPolicy: WorkflowAIToolPolicy,
    readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy,
  ) {}

  static from(options: StatusReportChatInputOptions): StatusReportChatInput {
    const instruction = statusReportPrompt(options.publicStatusView);
    return new StatusReportChatInput(
      instruction,
      [
        chatSystemPrompt(options.workspacePath),
        ...PromptRunStatusReport.systemGuidance(),
      ].join('\n\n'),
      [{ role: 'user', content: instruction }],
      options.model,
      options.reasoningEffort,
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
      toolPolicy: this.toolPolicy,
      runtimeSandbox: this.runtimeSandbox,
    };
  }
}
