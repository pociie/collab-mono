import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  DynamicAgentDescriptor,
  DynamicWorkflowExpectedOutput,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  RuntimeFilesystemSandboxPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type {
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type {
  OrchestratorRun,
} from '../../../../domain/prompt-run/index.js';
import {
  chatSystemPrompt,
} from '../prompt-run/prompt-material/prompt-run-prompt-composition.js';
import type {
  GenerateAgentReply,
  PrepareCompanionAgentTurn,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';

import type {
  DynamicWorkflowCompanionExecutionCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';
import {
  PromptRunDynamicWorkflowCompanionTurnProjection,
  PromptRunStreamState,
  type PromptRunWorkflowAIStreamEvent,
} from '../../../../domain/prompt-run/index.js';
import {
  DynamicWorkflowCompanionRunLifecycle,
} from './dynamic-workflow-companion-run-lifecycle.js';

export interface DynamicWorkflowCompanionExecutionInput {
  readonly client: ChatPromptClientPort;
  readonly runs: DynamicWorkflowCompanionExecutionCollaboration;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly orchestratorRun: OrchestratorRun;
  readonly companionRuns: readonly SubAgentRun[];
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly generateAgentReply: GenerateAgentReply;
  readonly reasoningEffort?: 'low' | 'medium' | 'high';
}

export async function runDynamicWorkflowCompanions(
  input: DynamicWorkflowCompanionExecutionInput,
): Promise<readonly SubAgentRun[]> {
  const completedRuns: SubAgentRun[] = [];
  for (const companionRun of input.companionRuns) {
    if (input.runs.isCancelled(input.orchestratorRun, companionRun)) {
      return completedRuns;
    }
    const turnProjection = PromptRunDynamicWorkflowCompanionTurnProjection
      .from<DynamicWorkflowExpectedOutput, DynamicAgentDescriptor>(companionRun)
      .snapshot();
    const turn = input.prepareCompanionAgentTurn.conduct({
      systemPreamble: chatSystemPrompt(input.workspacePath),
      companion: turnProjection.companion,
      context: turnProjection.context,
      model: turnProjection.model,
      reasoningEffort: input.reasoningEffort,
      toolPolicy: input.toolPolicy,
      runtimeSandbox: input.runtimeSandbox,
    });
    const companionLifecycle = DynamicWorkflowCompanionRunLifecycle.from({
      client: input.client,
      runs: input.runs,
    });
    let activeRun = companionLifecycle.begin({
      companionRun,
      traceSummary: turn.traceSummary,
    });

    let reply = '';
    try {
      for await (const event of input.generateAgentReply.conduct(turn.chatInput)) {
        if (input.runs.isCancelled(input.orchestratorRun, activeRun)) {
          return completedRuns;
        }
        const step = PromptRunStreamState
          .forRun(activeRun.id)
          .workflowAIStreamStep(event as PromptRunWorkflowAIStreamEvent, {
            projectTraceEvents: true,
          });
        if (step.reasoningText) {
          activeRun = input.runs.appendSubAgentReasoning(input.client, activeRun, step.reasoningText);
        }
        if (step.trace) {
          input.runs.emitRunTrace(input.client, step.trace);
        }
        if (step.replyDelta) reply += step.replyDelta;
        if (step.completedReply !== undefined) {
          reply = step.completedReply;
        }
      }
    } catch (err) {
      const failedRun = companionLifecycle.fail({
        activeRun,
        error: err,
      });
      completedRuns.push(failedRun);
      continue;
    }
    const completedRun = companionLifecycle.complete({
      activeRun,
      reply,
      outputSummary: turn.outputSummary,
      outputData: turnProjection.outputData,
    });
    completedRuns.push(completedRun);
  }
  return completedRuns;
}
