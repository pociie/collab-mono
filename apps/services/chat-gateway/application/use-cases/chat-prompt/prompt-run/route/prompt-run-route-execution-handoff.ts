import type {
  ModelReplyHandoffInput,
  PromptRunRouteExecutionHandoffInput,
  StatusReportHandoffInput,
  WorkspaceEditHandoffInput,
} from './prompt-run-route-execution-handoff-types.js';
import { PromptRunRouteExecutionBaseHandoff } from './prompt-run-route-execution-base-handoff.js';

export class PromptRunRouteExecutionHandoff {
  private constructor(private readonly input: PromptRunRouteExecutionHandoffInput) {}

  static from(input: PromptRunRouteExecutionHandoffInput): PromptRunRouteExecutionHandoff {
    return new PromptRunRouteExecutionHandoff(input);
  }

  statusReport(): StatusReportHandoffInput {
    return {
      ...this.base().snapshot(),
      content: this.input.request.content,
      generateAgentReply: this.input.generateAgentReply,
    };
  }

  workspaceEditApproval(): WorkspaceEditHandoffInput {
    return {
      ...this.base().snapshot(),
      request: this.input.request,
      generateAgentReply: this.input.generateAgentReply,
      generateStructuredOutput: this.input.generateStructuredOutput,
      effectiveAttachments: this.input.effectiveAttachments,
      promptRunLookup: this.input.promptRunLookup,
      routeControl: this.input.routeControl,
      routeExecutionAuthority: this.input.routeExecutionAuthority,
    };
  }

  modelReply(): ModelReplyHandoffInput {
    return {
      ...this.base().snapshot(),
      content: this.input.request.content,
      history: this.input.request.history,
      generateAgentReply: this.input.generateAgentReply,
      effectiveAttachments: this.input.effectiveAttachments,
      promptRunLookup: this.input.promptRunLookup,
      routeControl: this.input.routeControl,
    };
  }

  private base(): PromptRunRouteExecutionBaseHandoff {
    return PromptRunRouteExecutionBaseHandoff.from(this.input);
  }
}
