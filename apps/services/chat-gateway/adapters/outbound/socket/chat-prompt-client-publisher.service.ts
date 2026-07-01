import type {
  ChatPromptClientPort,
} from '../../../application/ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../domain/prompt-run/index.js';
import { Injectable } from '@nestjs/common';
import type {
  ChatPromptClientPublisher,
} from '../../../application/ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  PromptRunRuntimeInspectionResult,
  PromptRunSessionSearchResults,
  WorkspaceEditApprovalRequest,
} from '../../../domain/prompt-run/index.js';
import type {
  CoordinationRequest,
  CoordinationNegotiationSessionRecord,
} from '../../../domain/coordination/index.js';
import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type {
  RunStatusSnapshot,
} from '../../../domain/prompt-run/index.js';
import type {
  WorkflowModification,
} from '../../../domain/workflow-modification/index.js';
import {
  ChatCoordinationSocketEvents,
} from './chat-coordination-socket-events.js';
import {
  ChatReplySocketEvents,
} from './chat-reply-socket-events.js';
import {
  ChatStatusSocketEvents,
} from './chat-status-socket-events.js';
import {
  emitClientSocketEvent,
} from './client-socket-event.js';

@Injectable()
export class ChatPromptClientPublisherService implements ChatPromptClientPublisher {
  replyStarted(client: ChatPromptClientPort, input: {
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
    startedAt: number;
  }): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.started(input));
  }

  replyError(client: ChatPromptClientPort, input: {
    message: string;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.error(input));
  }

  replyDelta(client: ChatPromptClientPort, input: {
    delta: string;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.delta(input));
  }

  reasoningDelta(client: ChatPromptClientPort, input: {
    delta: string;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.reasoningDelta(input));
  }

  traceEvent(client: ChatPromptClientPort, input: {
    event: WorkflowAITraceEvent | Record<string, unknown>;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.trace(input));
  }

  streamEvent(client: ChatPromptClientPort, event: WorkflowAIStreamEvent, refs: {
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
  }): void {
    const socketEvent = ChatReplySocketEvents.stream(event, refs);
    if (socketEvent) emitClientSocketEvent(client, socketEvent);
  }

  approvalRequested(client: ChatPromptClientPort, approval: WorkspaceEditApprovalRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.approvalRequested(approval));
  }

  approvalUpdated(client: ChatPromptClientPort, approval: WorkspaceEditApprovalRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.approvalUpdated(approval));
  }

  negotiationSessionStarted(client: ChatPromptClientPort, session: CoordinationNegotiationSessionRecord): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.negotiationSessionStarted(session));
  }

  negotiationSessionUpdated(client: ChatPromptClientPort, session: CoordinationNegotiationSessionRecord): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.negotiationSessionUpdated(session));
  }

  coordinationRequested(client: ChatPromptClientPort, coordination: CoordinationRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.coordinationRequested(coordination));
  }

  coordinationUpdated(client: ChatPromptClientPort, coordination: CoordinationRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.coordinationUpdated(coordination));
  }

  coordinationResolved(client: ChatPromptClientPort, coordination: CoordinationRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.coordinationResolved(coordination));
  }

  runStatusSnapshot(client: ChatPromptClientPort, snapshot: RunStatusSnapshot): void {
    emitClientSocketEvent(client, ChatStatusSocketEvents.runStatusSnapshot(snapshot));
  }

  runtimeInspection(client: ChatPromptClientPort, inspection: PromptRunRuntimeInspectionResult): void {
    emitClientSocketEvent(client, ChatStatusSocketEvents.runtimeInspection(inspection));
  }

  sessionSearchResults(client: ChatPromptClientPort, results: PromptRunSessionSearchResults): void {
    emitClientSocketEvent(client, ChatStatusSocketEvents.sessionSearchResults(results));
  }

  workflowModificationProposed(
    client: ChatPromptClientPort,
    modification: WorkflowModification | null,
  ): void {
    emitClientSocketEvent(client, ChatStatusSocketEvents.workflowModificationProposed(modification));
  }

  replyCompleted(client: ChatPromptClientPort, input: {
    content: string;
    requestRef: PromptRunRequestRef;
    taskRef?: PromptRunTaskRef;
    completedAt: number;
  }): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.completed(input));
  }
}
