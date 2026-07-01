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
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../../../../domain/prompt-run/index.js';

import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';
import {
  workspaceEditPrompt,
} from '../prompt-run/prompt-material/prompt-run-prompt-composition.js';
import type {
  SubAgentRunOpeningCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  WorkspaceEditPlanning,
} from '../../../../domain/prompt-run/index.js';

export interface WorkspaceEditRunOpeningInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly content: string;
  readonly workspacePath: string;
  readonly history?: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly attachments?: readonly PromptRunPromptFileAttachment[];
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId: string;
}

export class WorkspaceEditPlanningRunOpening {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunOpeningCollaboration;
    readonly promptRunLookup: PromptRunLookup;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunOpeningCollaboration;
    readonly promptRunLookup: PromptRunLookup;
  }): WorkspaceEditPlanningRunOpening {
    return new WorkspaceEditPlanningRunOpening({
      client: input.client,
      runs: input.runs,
      promptRunLookup: input.promptRunLookup,
    });
  }

  open(input: WorkspaceEditRunOpeningInput): SubAgentRun {
    const description = WorkspaceEditPlanning.from(input.runtimeClaim).description();
    return this.context.runs.createSubAgentRun(this.context.client, input.orchestratorRun, {
      label: description.label,
      purpose: description.purpose,
      instruction: workspaceEditPrompt({
        content: input.content,
        workspacePath: input.workspacePath,
        history: input.history ?? [],
        contextRefs: input.contextRefs,
        attachments: input.attachments,
        lookup: this.context.promptRunLookup,
      }),
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
    });
  }
}
