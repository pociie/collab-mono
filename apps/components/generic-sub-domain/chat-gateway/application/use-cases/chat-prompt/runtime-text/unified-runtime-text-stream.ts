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
  AgentRuntimeDriverEvent,
} from '../../../ports/outbound/runtime/index.js';
import type {
  RuntimeTextStreamPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RuntimeStreamCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  PromptRunStreamState,
  type PromptRunUnifiedRuntimeStreamEvent,
} from '../../../../domain/prompt-run/index.js';

export interface UnifiedRuntimeTextStreamResult {
  readonly cancelled: boolean;
  readonly reply: string;
  readonly subAgentRun: SubAgentRun;
}

export interface UnifiedRuntimeTextStreamInput {
  readonly events: AsyncIterable<AgentRuntimeDriverEvent>;
  readonly client: ChatPromptClientPort;
  readonly runs: RuntimeStreamCollaboration;
  readonly publisher: RuntimeTextStreamPublisher;
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
}

export async function consumeUnifiedRuntimeTextStream(
  input: UnifiedRuntimeTextStreamInput,
): Promise<UnifiedRuntimeTextStreamResult> {
  let activeRun = input.subAgentRun;
  let reply = '';
  for await (const event of input.events) {
    if (input.runs.isCancelled(input.orchestratorRun, activeRun)) {
      return { cancelled: true, reply, subAgentRun: activeRun };
    }
    const step = PromptRunStreamState
      .forRun(activeRun.id)
      .unifiedRuntimeStreamStep(event as PromptRunUnifiedRuntimeStreamEvent);
    if (step.reasoningText) {
      activeRun = input.runs.appendSubAgentReasoning(input.client, activeRun, step.reasoningText);
    }
    if (step.trace) {
      input.runs.emitRunTrace(input.client, step.trace);
    }
    if (step.clientStreamEvent) {
      input.publisher.streamEvent(input.client, step.clientStreamEvent, {
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
    if (step.replyDelta) {
      reply += step.replyDelta;
      input.publisher.replyDelta(input.client, {
        delta: step.replyDelta,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
    if (step.completedReply !== undefined) {
      reply = step.completedReply;
    }
  }
  return { cancelled: false, reply, subAgentRun: activeRun };
}
