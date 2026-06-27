import { Injectable } from '@nestjs/common';
import type {
  ChatPromptClientPort,
  ChatPromptClientPublisher,
} from '../../../application/ports/outbound/chat-prompt-ports.js';
import type {
  ApprovalRequestDto,
  ChatRequestRefDto,
  ChatTaskRefDto,
} from '../../../application/services/types.js';
import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '@collab/feature-agent-runtime';

function taskRefWithStatus(
  taskRef: ChatTaskRefDto | undefined,
  status: NonNullable<ChatTaskRefDto['status']>,
): ChatTaskRefDto | undefined {
  return taskRef ? { ...taskRef, status } : undefined;
}

@Injectable()
export class ChatPromptClientPublisherService implements ChatPromptClientPublisher {
  replyStarted(client: ChatPromptClientPort, input: {
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
    startedAt: number;
  }): void {
    client.emit('chat_reply_started', {
      requestRef: input.requestRef,
      taskRef: taskRefWithStatus(input.taskRef, 'running'),
      startedAt: input.startedAt,
    });
  }

  replyError(client: ChatPromptClientPort, input: {
    message: string;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void {
    client.emit('chat_reply_error', {
      message: input.message,
      requestRef: input.requestRef,
      taskRef: taskRefWithStatus(input.taskRef, 'failed'),
    });
  }

  replyDelta(client: ChatPromptClientPort, input: {
    delta: string;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void {
    client.emit('chat_reply_delta', {
      delta: input.delta,
      requestRef: input.requestRef,
      taskRef: taskRefWithStatus(input.taskRef, 'running'),
    });
  }

  reasoningDelta(client: ChatPromptClientPort, input: {
    delta: string;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void {
    client.emit('chat_reasoning_delta', {
      delta: input.delta,
      requestRef: input.requestRef,
      taskRef: taskRefWithStatus(input.taskRef, 'running'),
    });
  }

  traceEvent(client: ChatPromptClientPort, input: {
    event: WorkflowAITraceEvent | Record<string, unknown>;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void {
    client.emit('chat_trace_event', {
      event: input.event,
      requestRef: input.requestRef,
      taskRef: taskRefWithStatus(input.taskRef, 'running'),
    });
  }

  streamEvent(client: ChatPromptClientPort, event: WorkflowAIStreamEvent, refs: {
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
  }): void {
    if (event.type === 'text_delta') {
      this.replyDelta(client, { delta: event.text, requestRef: refs.requestRef, taskRef: refs.taskRef });
      return;
    }
    if (event.type === 'reasoning_summary_delta') {
      this.reasoningDelta(client, { delta: event.text, requestRef: refs.requestRef, taskRef: refs.taskRef });
      return;
    }
    if (event.type === 'trace_event') {
      this.traceEvent(client, { event: event.event, requestRef: refs.requestRef, taskRef: refs.taskRef });
    }
  }

  approvalRequested(client: ChatPromptClientPort, approval: ApprovalRequestDto): void {
    client.emit('approval_requested', { approval });
  }

  replyCompleted(client: ChatPromptClientPort, input: {
    content: string;
    requestRef: ChatRequestRefDto;
    taskRef?: ChatTaskRefDto;
    completedAt: number;
  }): void {
    client.emit('chat_reply', {
      content: input.content,
      requestRef: input.requestRef,
      taskRef: taskRefWithStatus(input.taskRef, 'completed'),
      completedAt: input.completedAt,
    });
  }
}
