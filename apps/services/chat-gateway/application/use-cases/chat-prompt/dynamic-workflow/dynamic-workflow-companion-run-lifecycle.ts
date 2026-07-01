import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import {
  friendlyAIErrorMessage,
  PromptRunFailureSettlement,
  PromptRunStreamState,
} from '../../../../domain/prompt-run/index.js';

import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  SubAgentRunTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  createDynamicWorkflowCompanionRunLifecycleContext,
  type DynamicWorkflowCompanionRunLifecycleContext,
  type DynamicWorkflowCompanionRunLifecycleContextInput,
} from './dynamic-workflow-companion-run-lifecycle-collaborators.js';

export type {
  DynamicWorkflowCompanionRunCompleter,
  DynamicWorkflowCompanionRunLifecycleContext,
  DynamicWorkflowCompanionRunLifecycleContextInput,
} from './dynamic-workflow-companion-run-lifecycle-collaborators.js';

export class DynamicWorkflowCompanionRunLifecycle {
  private constructor(private readonly context: DynamicWorkflowCompanionRunLifecycleContext) {}

  static from(input: DynamicWorkflowCompanionRunLifecycleContextInput): DynamicWorkflowCompanionRunLifecycle {
    return new DynamicWorkflowCompanionRunLifecycle(
      createDynamicWorkflowCompanionRunLifecycleContext(input),
    );
  }

  begin(input: {
    readonly companionRun: SubAgentRun;
    readonly traceSummary: string;
  }): SubAgentRun {
    const activeRun = this.context.runs.updateSubAgentRun(this.context.client, input.companionRun, {
      status: 'running',
      completedAt: undefined,
      output: undefined,
    });
    this.context.runs.emitRunTrace(
      this.context.client,
      PromptRunStreamState.forRun(activeRun.id).modelStartedTrace(input.traceSummary),
    );
    return activeRun;
  }

  fail(input: {
    readonly activeRun: SubAgentRun;
    readonly error: unknown;
  }): SubAgentRun {
    const failure = PromptRunFailureSettlement.from({
      runId: input.activeRun.id,
      runKind: 'sub_agent',
      message: friendlyAIErrorMessage(input.error),
      completedAt: this.context.now(),
    });
    const impact = failure.subAgentFailureImpact();
    const failedRun = this.context.runs.updateSubAgentRun(
      this.context.client,
      input.activeRun,
      impact.subAgentPatch,
    );
    this.context.runs.emitRunTrace(this.context.client, impact.failedTrace);
    return failedRun;
  }

  complete(input: {
    readonly activeRun: SubAgentRun;
    readonly reply: string;
    readonly outputSummary: string;
    readonly outputData?: unknown;
  }): SubAgentRun {
    return this.context.completion.complete({
      subAgentRun: input.activeRun,
      reply: input.reply,
      outputSummary: input.outputSummary,
      traceSummary: input.outputSummary,
      outputData: input.outputData,
    });
  }
}
