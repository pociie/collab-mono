import type { WorkflowAIStreamEvent, WorkflowAITraceEvent } from '../runtime/runtime-read-model.js';
import type {
  WorkspaceEditApprovalRequest,
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  CoordinationRequest,
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type { RunStatusSnapshot } from '../../../../domain/prompt-run/index.js';
import type { WorkflowModification } from '../../../../domain/workflow-modification/index.js';
import type { ChatPromptClientPort } from '../../client/chat-client-port.js';
import type {
  ChatRenderableComponentDescriptor,
  PromptRunRuntimeInspectionResult,
  PromptRunSessionSearchResults,
} from '../../../../domain/prompt-run/index.js';
import type { ContextRequiredRequest } from '../hitl/context-required-workflow.js';

export const CHAT_PROMPT_CLIENT_PUBLISHER = Symbol('CHAT_PROMPT_CLIENT_PUBLISHER');

export interface ReplyStartedPublisher {
  replyStarted(
    client: ChatPromptClientPort,
    input: {
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
      startedAt: number;
    },
  ): void;
}

export interface ReplyErrorPublisher {
  replyError(
    client: ChatPromptClientPort,
    input: {
      message: string;
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void;
}

export interface ReplyDeltaPublisher {
  replyDelta(
    client: ChatPromptClientPort,
    input: {
      delta: string;
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void;
}

export interface ModelReasoningSummaryDeltaPublisher {
  reasoningDelta(
    client: ChatPromptClientPort,
    input: {
      delta: string;
      source: 'model';
      format: 'summary_delta';
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void;
}

export interface TraceEventPublisher {
  traceEvent(
    client: ChatPromptClientPort,
    input: {
      event: WorkflowAITraceEvent | Record<string, unknown>;
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void;
}

export interface StreamEventPublisher {
  streamEvent(
    client: ChatPromptClientPort,
    event: WorkflowAIStreamEvent,
    refs: {
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
    },
  ): void;
}

export interface ApprovalRequestPublisher {
  approvalRequested(client: ChatPromptClientPort, approval: WorkspaceEditApprovalRequest): void;
}

export interface ApprovalUpdatePublisher {
  approvalUpdated(client: ChatPromptClientPort, approval: WorkspaceEditApprovalRequest): void;
}

export interface NegotiationSessionStartPublisher {
  negotiationSessionStarted(
    client: ChatPromptClientPort,
    session: CoordinationNegotiationSessionRecord,
  ): void;
}

export interface NegotiationSessionUpdatePublisher {
  negotiationSessionUpdated(
    client: ChatPromptClientPort,
    session: CoordinationNegotiationSessionRecord,
  ): void;
}

export interface CoordinationRequestPublisher {
  coordinationRequested(client: ChatPromptClientPort, coordination: CoordinationRequest): void;
}

export interface CoordinationUpdatePublisher {
  coordinationUpdated(client: ChatPromptClientPort, coordination: CoordinationRequest): void;
}

export interface CoordinationResolutionPublisher {
  coordinationResolved(client: ChatPromptClientPort, coordination: CoordinationRequest): void;
}

export interface ContextRequiredPublicationCapability {
  contextRequired?(client: ChatPromptClientPort, request: ContextRequiredRequest): void;
}

export interface ContextRequiredPublisher extends ContextRequiredPublicationCapability {
  contextRequired(client: ChatPromptClientPort, request: ContextRequiredRequest): void;
}

export interface RunStatusSnapshotPublisher {
  runStatusSnapshot(client: ChatPromptClientPort, snapshot: RunStatusSnapshot): void;
}

export interface RuntimeInspectionPublisher {
  runtimeInspection(
    client: ChatPromptClientPort,
    inspection: PromptRunRuntimeInspectionResult,
  ): void;
}

export interface SessionSearchResultsPublisher {
  sessionSearchResults(client: ChatPromptClientPort, results: PromptRunSessionSearchResults): void;
}

export interface WorkflowModificationProposalPublisher {
  workflowModificationProposed(
    client: ChatPromptClientPort,
    modification: WorkflowModification | null,
  ): void;
}

export interface ChatComponentDescriptorPublisher {
  componentReady(client: ChatPromptClientPort, component: ChatRenderableComponentDescriptor): void;
  componentUpdated(
    client: ChatPromptClientPort,
    component: ChatRenderableComponentDescriptor,
  ): void;
  componentRemoved(
    client: ChatPromptClientPort,
    component: ChatRenderableComponentDescriptor,
  ): void;
}

export interface ReplyCompletionPublisher {
  replyCompleted(
    client: ChatPromptClientPort,
    input: {
      content: string;
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
      completedAt: number;
    },
  ): void;
}

export interface ReplyStreamPublisher extends ReplyDeltaPublisher, ReplyCompletionPublisher {}

export interface RuntimeStreamEventPublisher extends StreamEventPublisher {}

export interface RuntimeTextStreamPublisher extends StreamEventPublisher, ReplyDeltaPublisher {}

export interface RuntimeAnswerPublisher
  extends RuntimeTextStreamPublisher, ReplyCompletionPublisher {}

export interface WorkspaceEditPlanningPublisher extends TraceEventPublisher {}

export interface NegotiationCoordinationPublisher
  extends NegotiationSessionStartPublisher, CoordinationRequestPublisher {}

export interface ApprovalRequestTracePublisher
  extends ApprovalRequestPublisher, TraceEventPublisher {}

export interface WorkspaceEditApprovalPublisher
  extends
    NegotiationCoordinationPublisher,
    WorkspaceEditPlanningPublisher,
    ReplyStreamPublisher,
    ApprovalRequestTracePublisher {}

export interface RouteAnswerPublisher
  extends
    ReplyStartedPublisher,
    RuntimeAnswerPublisher,
    WorkspaceEditApprovalPublisher,
    ContextRequiredPublisher {}

export interface RunCancellationPublisher extends ApprovalUpdatePublisher, ReplyErrorPublisher {}

export interface RoutingRecommendationPublisher extends RunStatusSnapshotPublisher {}

export interface RunStatusProjectionPublisher
  extends RunStatusSnapshotPublisher, RuntimeInspectionPublisher {}

export interface SessionSearchPublisher extends SessionSearchResultsPublisher {}

export interface WorkflowModificationPublisher extends WorkflowModificationProposalPublisher {}

export interface ChatRenderableComponentPublisher extends ChatComponentDescriptorPublisher {}

export interface WorkspaceApprovalConclusionPublisher
  extends TraceEventPublisher, ReplyErrorPublisher, ReplyStreamPublisher {}

export interface NegotiationResolutionPublisher
  extends ReplyErrorPublisher, ReplyCompletionPublisher {}

export interface CoordinationWorkflowPublisher
  extends
    NegotiationSessionUpdatePublisher,
    CoordinationUpdatePublisher,
    CoordinationResolutionPublisher,
    RunStatusSnapshotPublisher {}

export interface ChatPromptClientPublisher
  extends
    ReplyStartedPublisher,
    ReplyErrorPublisher,
    ReplyDeltaPublisher,
    ModelReasoningSummaryDeltaPublisher,
    TraceEventPublisher,
    StreamEventPublisher,
    ApprovalRequestPublisher,
    ApprovalUpdatePublisher,
    NegotiationSessionStartPublisher,
    NegotiationSessionUpdatePublisher,
    CoordinationRequestPublisher,
    CoordinationUpdatePublisher,
    CoordinationResolutionPublisher,
    ContextRequiredPublisher,
    RunStatusSnapshotPublisher,
    ChatComponentDescriptorPublisher,
    ReplyCompletionPublisher {}
