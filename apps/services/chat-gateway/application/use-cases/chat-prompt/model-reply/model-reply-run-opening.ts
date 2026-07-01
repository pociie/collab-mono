import type {
  CollabAgentEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  ChatRuntimeAgentClaim,
} from '../../../ports/outbound/runtime/index.js';
import type {
  PromptRunContextRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';
import {
  withContextRefs,
} from '../prompt-run/prompt-material/prompt-run-prompt-composition.js';

import type {
  SubAgentRunOpeningCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  PromptRunModelReply,
} from '../../../../domain/prompt-run/index.js';

export function modelReplyRunInstruction(input: {
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly content: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly promptRunLookup: PromptRunLookup;
}): string {
  return [
    input.runtimeClaim.agent?.agent.instructions
      ? `[Agent Instructions]\n${input.runtimeClaim.agent.agent.instructions}`
      : '',
    withContextRefs(input.content, input.contextRefs, input.promptRunLookup),
  ].filter(Boolean).join('\n\n');
}

export interface ModelReplyRunOpeningInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly content: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly promptRunLookup: PromptRunLookup;
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId: string;
}

export class ModelReplyRunOpening {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunOpeningCollaboration;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunOpeningCollaboration;
  }): ModelReplyRunOpening {
    return new ModelReplyRunOpening({
      client: input.client,
      runs: input.runs,
    });
  }

  open(input: ModelReplyRunOpeningInput): SubAgentRun {
    const description = PromptRunModelReply.from(input.runtimeClaim).description();
    return this.context.runs.createSubAgentRun(this.context.client, input.orchestratorRun, {
      label: description.label,
      purpose: description.purpose,
      instruction: modelReplyRunInstruction({
        runtimeClaim: input.runtimeClaim,
        content: input.content,
        contextRefs: input.contextRefs,
        promptRunLookup: input.promptRunLookup,
      }),
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
    });
  }
}
