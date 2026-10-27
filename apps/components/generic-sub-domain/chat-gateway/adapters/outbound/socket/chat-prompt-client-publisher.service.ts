import type { ChatPromptClientPort } from '../../../application/ports/client/chat-client-port.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../domain/prompt-run/index.js';
import { Injectable } from '@nestjs/common';
import type { ChatPromptClientPublisher } from '../../../application/ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  ChatRenderableComponentDescriptor,
  PromptRunRuntimeInspectionResult,
  PromptRunSessionSearchResults,
  WorkspaceEditApprovalRequest,
} from '../../../domain/prompt-run/index.js';
import {
  approvalComponentDescriptor,
  coordinationComponentDescriptor,
  removedWorkflowModificationComponentDescriptor,
  runStatusComponentDescriptor,
  traceTimelineComponentDescriptor,
  workflowModificationComponentDescriptor,
} from '../../../domain/prompt-run/index.js';
import type {
  CoordinationRequest,
  CoordinationNegotiationSessionRecord,
} from '../../../domain/coordination/index.js';
import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type { RunStatusSnapshot } from '../../../domain/prompt-run/index.js';
import type { WorkflowModification } from '../../../domain/workflow-modification/index.js';
import { ChatCoordinationSocketEvents } from './chat-coordination-socket-events.js';
import { ChatComponentSocketEvents } from './chat-component-socket-events.js';
import { ChatReplySocketEvents } from './chat-reply-socket-events.js';
import { ChatStatusSocketEvents } from './chat-status-socket-events.js';
import { emitClientSocketEvent } from './client-socket-event.js';
import type { ContextRequiredRequest } from '../../../application/ports/outbound/hitl/context-required-workflow.js';

@Injectable()
export class ChatPromptClientPublisherService implements ChatPromptClientPublisher {
  replyStarted(
    client: ChatPromptClientPort,
    input: {
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
      startedAt: number;
    },
  ): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.started(input));
  }

  replyError(
    client: ChatPromptClientPort,
    input: {
      message: string;
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.error(input));
  }

  replyDelta(
    client: ChatPromptClientPort,
    input: {
      delta: string;
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.delta(input));
  }

  reasoningDelta(
    client: ChatPromptClientPort,
    input: {
      delta: string;
      source: 'model';
      format: 'summary_delta';
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.reasoningDelta(input));
  }

  traceEvent(
    client: ChatPromptClientPort,
    input: {
      event: WorkflowAITraceEvent | Record<string, unknown>;
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.trace(input));
  }

  streamEvent(
    client: ChatPromptClientPort,
    event: WorkflowAIStreamEvent,
    refs: {
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void {
    const socketEvent = ChatReplySocketEvents.stream(event, refs);
    if (socketEvent) emitClientSocketEvent(client, socketEvent);
  }

  approvalRequested(client: ChatPromptClientPort, approval: WorkspaceEditApprovalRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.approvalRequested(approval));
    this.componentReady(client, approvalComponentDescriptor(approval));
  }

  approvalUpdated(client: ChatPromptClientPort, approval: WorkspaceEditApprovalRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.approvalUpdated(approval));
    this.componentUpdated(client, approvalComponentDescriptor(approval));
  }

  negotiationSessionStarted(
    client: ChatPromptClientPort,
    session: CoordinationNegotiationSessionRecord,
  ): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.negotiationSessionStarted(session));
  }

  negotiationSessionUpdated(
    client: ChatPromptClientPort,
    session: CoordinationNegotiationSessionRecord,
  ): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.negotiationSessionUpdated(session));
  }

  coordinationRequested(client: ChatPromptClientPort, coordination: CoordinationRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.coordinationRequested(coordination));
    this.componentReady(client, coordinationComponentDescriptor(coordination));
  }

  coordinationUpdated(client: ChatPromptClientPort, coordination: CoordinationRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.coordinationUpdated(coordination));
    this.componentUpdated(client, coordinationComponentDescriptor(coordination));
  }

  coordinationResolved(client: ChatPromptClientPort, coordination: CoordinationRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.coordinationResolved(coordination));
    this.componentUpdated(client, coordinationComponentDescriptor(coordination));
  }

  contextRequired(client: ChatPromptClientPort, request: ContextRequiredRequest): void {
    emitClientSocketEvent(client, ChatCoordinationSocketEvents.contextRequired(request));
  }

  runStatusSnapshot(client: ChatPromptClientPort, snapshot: RunStatusSnapshot): void {
    emitClientSocketEvent(client, ChatStatusSocketEvents.runStatusSnapshot(snapshot));
    this.componentUpdated(client, runStatusComponentDescriptor(snapshot));
    this.componentUpdated(client, traceTimelineComponentDescriptor(snapshot));
  }

  runtimeInspection(
    client: ChatPromptClientPort,
    inspection: PromptRunRuntimeInspectionResult,
  ): void {
    emitClientSocketEvent(client, ChatStatusSocketEvents.runtimeInspection(inspection));
  }

  sessionSearchResults(client: ChatPromptClientPort, results: PromptRunSessionSearchResults): void {
    emitClientSocketEvent(client, ChatStatusSocketEvents.sessionSearchResults(results));
  }

  workflowModificationProposed(
    client: ChatPromptClientPort,
    modification: WorkflowModification | null,
  ): void {
    emitClientSocketEvent(
      client,
      ChatStatusSocketEvents.workflowModificationProposed(modification),
    );
    if (modification) {
      this.componentReady(client, workflowModificationComponentDescriptor(modification));
    } else {
      this.componentRemoved(client, removedWorkflowModificationComponentDescriptor());
    }
  }

  componentReady(client: ChatPromptClientPort, component: ChatRenderableComponentDescriptor): void {
    emitClientSocketEvent(client, ChatComponentSocketEvents.ready(component));
  }

  componentUpdated(
    client: ChatPromptClientPort,
    component: ChatRenderableComponentDescriptor,
  ): void {
    emitClientSocketEvent(client, ChatComponentSocketEvents.updated(component));
  }

  componentRemoved(
    client: ChatPromptClientPort,
    component: ChatRenderableComponentDescriptor,
  ): void {
    emitClientSocketEvent(client, ChatComponentSocketEvents.removed(component));
  }

  replyCompleted(
    client: ChatPromptClientPort,
    input: {
      content: string;
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
      completedAt: number;
    },
  ): void {
    emitClientSocketEvent(client, ChatReplySocketEvents.completed(input));
  }
}
