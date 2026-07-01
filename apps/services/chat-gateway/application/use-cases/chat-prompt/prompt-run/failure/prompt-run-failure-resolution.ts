import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import {
  PromptRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';

import type {
  RunFailureCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';

export interface PromptRunFailureResolutionSnapshot {
  readonly subAgentRun?: SubAgentRun;
  readonly orchestratorRun?: OrchestratorRun;
}

export class PromptRunFailureResolution {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runs: RunFailureCollaboration;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: RunFailureCollaboration;
  }): PromptRunFailureResolution {
    return new PromptRunFailureResolution(input);
  }

  resolve(input: {
    readonly message: string;
    readonly subAgentRun?: SubAgentRun;
    readonly orchestratorRun?: OrchestratorRun;
    readonly completedAt: number;
  }): PromptRunFailureResolutionSnapshot {
    return {
      subAgentRun: input.subAgentRun
        ? this.resolveSubAgentRun({
          run: input.subAgentRun,
          message: input.message,
          completedAt: input.completedAt,
        })
        : undefined,
      orchestratorRun: input.orchestratorRun
        ? this.resolveOrchestratorRun({
          run: input.orchestratorRun,
          message: input.message,
          completedAt: input.completedAt,
        })
        : undefined,
    };
  }

  private resolveSubAgentRun(input: {
    readonly run: SubAgentRun;
    readonly message: string;
    readonly completedAt: number;
  }): SubAgentRun {
    const failure = PromptRun
      .fromOrchestrator(input.run.orchestratorRunId)
      .failSubAgent({
        runId: input.run.id,
        message: input.message,
        completedAt: input.completedAt,
      });
    const run = this.context.runs.updateSubAgentRun(
      this.context.client,
      input.run,
      failure.patch,
    );
    for (const trace of failure.traces) {
      this.context.runs.emitRunTrace(this.context.client, trace);
    }
    return run;
  }

  private resolveOrchestratorRun(input: {
    readonly run: OrchestratorRun;
    readonly message: string;
    readonly completedAt: number;
  }): OrchestratorRun {
    const failure = PromptRun
      .fromOrchestrator(input.run.id)
      .failOrchestrator({
        runId: input.run.id,
        message: input.message,
        completedAt: input.completedAt,
      });
    const run = this.context.runs.updateOrchestratorRun(
      this.context.client,
      input.run,
      failure.patch,
    );
    for (const trace of failure.traces) {
      this.context.runs.emitRunTrace(this.context.client, trace);
    }
    return run;
  }
}
