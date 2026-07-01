import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunContextRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

import type {
  SubAgentRunOpeningCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  WorkspaceEditAccessBoundary,
} from '../../../../domain/prompt-run/index.js';

export class WorkspaceEditAccessBoundaryRunOpening {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunOpeningCollaboration;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunOpeningCollaboration;
  }): WorkspaceEditAccessBoundaryRunOpening {
    return new WorkspaceEditAccessBoundaryRunOpening({
      client: input.client,
      runs: input.runs,
    });
  }

  open(input: WorkspaceEditAccessBoundaryRunOpeningInput): SubAgentRun {
    const description = WorkspaceEditAccessBoundary.runDescription();
    return this.context.runs.createSubAgentRun(this.context.client, input.orchestratorRun, {
      label: description.label,
      purpose: description.purpose,
      instruction: input.instruction,
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
    });
  }
}

export interface WorkspaceEditAccessBoundaryRunOpeningInput {
    readonly orchestratorRun: OrchestratorRun;
    readonly instruction: string;
    readonly contextRefs: readonly PromptRunContextRef[];
    readonly providerId?: string;
    readonly model?: string;
    readonly flowId: string;
}
