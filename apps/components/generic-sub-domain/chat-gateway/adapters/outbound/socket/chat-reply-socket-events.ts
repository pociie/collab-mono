import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../domain/prompt-run/index.js';
import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type { ClientSocketEvent } from './client-socket-event.js';

const taskRefWithStatus = (
  taskRef: PromptRunTaskRef | undefined,
  status: NonNullable<PromptRunTaskRef['status']>,
): PromptRunTaskRef | undefined => (taskRef ? { ...taskRef, status } : undefined);

export class ChatReplySocketEvents {
  static started(input: {
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
    startedAt: number;
  }): ClientSocketEvent {
    return {
      event: 'chat_reply_started',
      payload: {
        requestRef: input.requestRef,
        taskRef: taskRefWithStatus(input.taskRef, 'running'),
        startedAt: input.startedAt,
      },
    };
  }

  static error(input: {
    message: string;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): ClientSocketEvent {
    return {
      event: 'chat_reply_error',
      payload: {
        message: input.message,
        requestRef: input.requestRef,
        taskRef: taskRefWithStatus(input.taskRef, 'failed'),
      },
    };
  }

  static delta(input: {
    delta: string;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): ClientSocketEvent {
    return {
      event: 'chat_reply_delta',
      payload: {
        delta: input.delta,
        requestRef: input.requestRef,
        taskRef: taskRefWithStatus(input.taskRef, 'running'),
      },
    };
  }

  static reasoningDelta(input: {
    delta: string;
    source: 'model';
    format: 'summary_delta';
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): ClientSocketEvent {
    return {
      event: 'chat_reasoning_delta',
      payload: {
        delta: input.delta,
        source: input.source,
        format: input.format,
        requestRef: input.requestRef,
        taskRef: taskRefWithStatus(input.taskRef, 'running'),
      },
    };
  }

  static trace(input: {
    event: WorkflowAITraceEvent | Record<string, unknown>;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): ClientSocketEvent {
    return {
      event: 'chat_trace_event',
      payload: {
        event: input.event,
        requestRef: input.requestRef,
        taskRef: taskRefWithStatus(input.taskRef, 'running'),
      },
    };
  }

  static stream(
    event: WorkflowAIStreamEvent,
    refs: {
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): ClientSocketEvent | undefined {
    if (event.type === 'text_delta') {
      return ChatReplySocketEvents.delta({
        delta: event.text,
        requestRef: refs.requestRef,
        taskRef: refs.taskRef,
      });
    }
    if (event.type === 'reasoning_summary_delta') {
      return ChatReplySocketEvents.reasoningDelta({
        delta: event.text,
        source: 'model',
        format: 'summary_delta',
        requestRef: refs.requestRef,
        taskRef: refs.taskRef,
      });
    }
    if (event.type === 'trace_event') {
      return ChatReplySocketEvents.trace({
        event: event.event,
        requestRef: refs.requestRef,
        taskRef: refs.taskRef,
      });
    }
    return undefined;
  }

  static completed(input: {
    content: string;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
    completedAt: number;
  }): ClientSocketEvent {
    return {
      event: 'chat_reply',
      payload: {
        content: input.content,
        requestRef: input.requestRef,
        taskRef: taskRefWithStatus(input.taskRef, 'completed'),
        completedAt: input.completedAt,
      },
    };
  }
}
