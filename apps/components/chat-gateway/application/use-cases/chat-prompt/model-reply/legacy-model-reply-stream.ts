import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '../../../ports/outbound/runtime/runtime-read-model.js';
import type {
  RuntimeStreamEventPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RuntimeStreamCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  PromptRunStreamState,
  type PromptRunWorkflowAIStreamEvent,
  type PromptRunTraceIntent,
} from '../../../../domain/prompt-run/index.js';

export interface LegacyModelReplyStreamResult {
  readonly cancelled: boolean;
  readonly reply: string;
  readonly subAgentRun: SubAgentRun;
}

export interface LegacyModelReplyStreamInput {
  readonly events: AsyncIterable<WorkflowAIStreamEvent>;
  readonly client: ChatPromptClientPort;
  readonly runs: RuntimeStreamCollaboration;
  readonly publisher: RuntimeStreamEventPublisher;
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly projectTraceEvents?: boolean;
}

export async function consumeLegacyModelReplyStream(
  input: LegacyModelReplyStreamInput,
): Promise<LegacyModelReplyStreamResult> {
  let reply = '';
  let subAgentRun = input.subAgentRun;
  for await (const event of input.events) {
    if (input.runs.isCancelled(input.orchestratorRun, subAgentRun)) {
      return { cancelled: true, reply, subAgentRun };
    }
    const step = PromptRunStreamState
      .forRun(subAgentRun.id)
      .workflowAIStreamStep(event as PromptRunWorkflowAIStreamEvent, {
        projectTraceEvents: input.projectTraceEvents,
      });
    if (step.reasoningText) {
      subAgentRun = input.runs.appendSubAgentReasoning(input.client, subAgentRun, step.reasoningText);
    }
    if (step.trace) {
      input.runs.emitRunTrace(input.client, step.trace);
    }
    if (step.replyDelta) reply += step.replyDelta;
    if (step.completedReply !== undefined) {
      reply = step.completedReply;
      continue;
    }
    if (step.clientStreamEvent) {
      input.publisher.streamEvent(input.client, step.clientStreamEvent as WorkflowAIStreamEvent, {
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
  }
  return { cancelled: false, reply, subAgentRun };
}

export function runTraceFromWorkflowAITraceEvent(
  subAgentRun: SubAgentRun,
  event: WorkflowAITraceEvent,
): PromptRunTraceIntent {
  const step = PromptRunStreamState.forRun(subAgentRun.id).workflowAIStreamStep(
    {
      type: 'trace_event',
      event,
    },
    { projectTraceEvents: true },
  );
  if (!step.trace) {
    throw new Error('Workflow trace event did not produce a prompt run trace.');
  }
  return step.trace;
}
