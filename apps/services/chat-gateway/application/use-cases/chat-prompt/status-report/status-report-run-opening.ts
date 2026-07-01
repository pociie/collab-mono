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
  PromptRunStatusReport,
} from '../../../../domain/prompt-run/index.js';

export function statusReportInstruction(): string {
  return PromptRunStatusReport.runDescription().instruction;
}

export interface StatusReportRunOpeningInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId: string;
}

export class StatusReportRunOpening {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunOpeningCollaboration;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunOpeningCollaboration;
  }): StatusReportRunOpening {
    return new StatusReportRunOpening({
      client: input.client,
      runs: input.runs,
    });
  }

  open(input: StatusReportRunOpeningInput): SubAgentRun {
    const description = PromptRunStatusReport.runDescription();
    return this.context.runs.createSubAgentRun(this.context.client, input.orchestratorRun, {
      label: description.label,
      purpose: description.purpose,
      instruction: description.instruction,
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
    });
  }
}
