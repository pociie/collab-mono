import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '../../../ports/outbound/runtime/runtime-read-model.js';
import type { RuntimeStreamEventPublisher } from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { RuntimeStreamCollaboration } from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  PromptRunStreamState,
  type PromptRunWorkflowAIStreamEvent,
  type PromptRunTraceIntent,
} from '../../../../domain/prompt-run/index.js';
import {
  nextRuntimeTextEventOrAbort,
  requestRuntimeTextIteratorReturn,
} from '../runtime-text/unified-runtime-text-stream.js';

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
  readonly cancellationSignal?: AbortSignal;
}

export async function consumeLegacyModelReplyStream(
  input: LegacyModelReplyStreamInput,
): Promise<LegacyModelReplyStreamResult> {
  let reply = '';
  let subAgentRun = input.subAgentRun;
  const iterator = input.events[Symbol.asyncIterator]();
  const signalCancelled = () => input.cancellationSignal?.aborted === true;
  const runCancelled = () => input.runs.isCancelled(input.orchestratorRun, subAgentRun);
  const cancelledResult = (): LegacyModelReplyStreamResult => {
    requestRuntimeTextIteratorReturn(iterator);
    return { cancelled: true, reply, subAgentRun };
  };
  while (true) {
    if (signalCancelled()) return cancelledResult();
    const next = await nextRuntimeTextEventOrAbort(iterator, input.cancellationSignal);
    if (!next) return { cancelled: true, reply, subAgentRun };
    if (next.done) {
      return { cancelled: signalCancelled() || runCancelled(), reply, subAgentRun };
    }
    if (signalCancelled() || runCancelled()) return cancelledResult();
    const event = next.value;
    const step = PromptRunStreamState.forRun(subAgentRun.id).workflowAIStreamStep(
      event as PromptRunWorkflowAIStreamEvent,
      {
        projectTraceEvents: input.projectTraceEvents,
      },
    );
    if (step.reasoningText) {
      if (signalCancelled()) return cancelledResult();
      subAgentRun = input.runs.appendSubAgentReasoning(
        input.client,
        subAgentRun,
        step.reasoningText,
      );
    }
    if (step.trace) {
      if (signalCancelled()) return cancelledResult();
      input.runs.emitRunTrace(input.client, step.trace);
    }
    if (step.replyDelta) {
      if (signalCancelled()) return cancelledResult();
      reply += step.replyDelta;
    }
    if (step.completedReply !== undefined) {
      if (signalCancelled()) return cancelledResult();
      reply = step.completedReply;
      continue;
    }
    if (step.clientStreamEvent) {
      if (signalCancelled()) return cancelledResult();
      input.publisher.streamEvent(input.client, step.clientStreamEvent as WorkflowAIStreamEvent, {
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
  }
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
