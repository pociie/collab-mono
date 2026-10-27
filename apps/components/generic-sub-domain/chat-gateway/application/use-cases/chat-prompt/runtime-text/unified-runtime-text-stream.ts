import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { AgentRuntimeDriverEvent } from '../../../ports/outbound/runtime/index.js';
import type { RuntimeTextStreamPublisher } from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { RuntimeStreamCollaboration } from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  PromptRunStreamState,
  type PromptRunUnifiedRuntimeStreamEvent,
} from '../../../../domain/prompt-run/index.js';

export interface UnifiedRuntimeTextStreamResult {
  readonly cancelled: boolean;
  /**
   * `unknown` means cancellation returned control before the runtime iterator
   * supplied positive termination evidence. Callers must not promote that
   * state to a settled model-step receipt.
   */
  readonly effectStatus: 'settled' | 'unknown';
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
  readonly cancellationSignal?: AbortSignal;
}

function observeLateRejection(operation: PromiseLike<unknown>): void {
  void Promise.resolve(operation).catch(() => undefined);
}

export function requestRuntimeTextIteratorReturn(iterator: AsyncIterator<unknown>): void {
  try {
    const returned = iterator.return?.();
    if (returned) observeLateRejection(returned);
  } catch {
    // Cancellation must return promptly even when an iterator refuses cleanup.
  }
}

export async function nextRuntimeTextEventOrAbort<T>(
  iterator: AsyncIterator<T>,
  signal?: AbortSignal,
): Promise<IteratorResult<T> | undefined> {
  if (signal?.aborted) {
    requestRuntimeTextIteratorReturn(iterator);
    return undefined;
  }
  const next = Promise.resolve().then(() => iterator.next());
  if (!signal) return next;

  let resolveAbort: (() => void) | undefined;
  const aborted = new Promise<void>(resolve => {
    resolveAbort = resolve;
  });
  const onAbort = () => resolveAbort?.();
  signal.addEventListener('abort', onAbort, { once: true });
  if (signal.aborted) onAbort();
  const outcome = await Promise.race([
    next.then(value => ({ kind: 'next' as const, value })),
    aborted.then(() => ({ kind: 'aborted' as const })),
  ]);
  signal.removeEventListener('abort', onAbort);

  if (outcome.kind === 'aborted') {
    observeLateRejection(next);
    requestRuntimeTextIteratorReturn(iterator);
    return undefined;
  }
  if (signal.aborted) {
    requestRuntimeTextIteratorReturn(iterator);
    return undefined;
  }
  return outcome.value;
}

export async function consumeUnifiedRuntimeTextStream(
  input: UnifiedRuntimeTextStreamInput,
): Promise<UnifiedRuntimeTextStreamResult> {
  let activeRun = input.subAgentRun;
  let reply = '';
  const iterator = input.events[Symbol.asyncIterator]();
  const signalCancelled = () => input.cancellationSignal?.aborted === true;
  const runCancelled = () => input.runs.isCancelled(input.orchestratorRun, activeRun);
  const cancelledResult = (): UnifiedRuntimeTextStreamResult => {
    requestRuntimeTextIteratorReturn(iterator);
    return { cancelled: true, effectStatus: 'unknown', reply, subAgentRun: activeRun };
  };
  while (true) {
    if (signalCancelled()) return cancelledResult();
    const next = await nextRuntimeTextEventOrAbort(iterator, input.cancellationSignal);
    if (!next) {
      return { cancelled: true, effectStatus: 'unknown', reply, subAgentRun: activeRun };
    }
    if (next.done) {
      const cancelled = signalCancelled() || runCancelled();
      return {
        cancelled,
        effectStatus: cancelled ? 'unknown' : 'settled',
        reply,
        subAgentRun: activeRun,
      };
    }
    if (signalCancelled() || runCancelled()) return cancelledResult();
    const event = next.value;
    const step = PromptRunStreamState.forRun(activeRun.id).unifiedRuntimeStreamStep(
      event as PromptRunUnifiedRuntimeStreamEvent,
    );
    if (step.reasoningText) {
      if (signalCancelled()) return cancelledResult();
      activeRun = input.runs.appendSubAgentReasoning(input.client, activeRun, step.reasoningText);
    }
    if (step.trace) {
      if (signalCancelled()) return cancelledResult();
      input.runs.emitRunTrace(input.client, step.trace);
    }
    if (step.clientStreamEvent) {
      if (signalCancelled()) return cancelledResult();
      input.publisher.streamEvent(input.client, step.clientStreamEvent, {
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
    if (step.replyDelta) {
      if (signalCancelled()) return cancelledResult();
      reply += step.replyDelta;
      input.publisher.replyDelta(input.client, {
        delta: step.replyDelta,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
    if (step.completedReply !== undefined) {
      if (signalCancelled()) return cancelledResult();
      reply = step.completedReply;
    }
  }
}
