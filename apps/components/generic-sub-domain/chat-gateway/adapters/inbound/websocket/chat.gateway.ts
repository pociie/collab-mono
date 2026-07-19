import 'reflect-metadata';
import { Inject } from '@nestjs/common';
import {
  WebSocketGateway, WebSocketServer,
  SubscribeMessage, MessageBody, ConnectedSocket,
  type OnGatewayConnection, type OnGatewayDisconnect,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type {
  OpenChatSession, PublishMessage, ReceiveInstruction,
  HaltExecution, ConfirmExecutionPlan, SubmitAdjustment, CloseDiscussion,
  OpenChatSessionInput, OpenedChatSession,
  MessagePublication, PublishedMessage,
  InstructionReception, InstructionOutcome,
  ExecutionHaltRequest, ExecutionHaltSettlement,
  ExecutionPlanConfirmation, ConfirmedExecutionPlan,
  AdjustmentSubmission,
  DiscussionClosure, ClosedDiscussion,
} from '../../../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  CLOSE_DISCUSSION,
  CONFIRM_PLAN,
  HALT_EXECUTION,
  OPEN_CHAT_SESSION,
  PUBLISH_MESSAGE,
  RECEIVE_INSTRUCTION,
  SUBMIT_ADJUSTMENT,
} from '../../../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  RESOLVE_WORKSPACE_APPROVAL,
  type ResolveWorkspaceApproval,
  type WorkspaceApprovalResolutionRequest,
} from '../../../application/ports/inbound/workspace-approval-use-case-ports.js';
import {
  RESOLVE_COORDINATION,
  RESOLVE_NEGOTIATION,
  SUBMIT_COORDINATION_RESPONSE,
  type CoordinationResolutionCommandRequest,
  type CoordinationResponseSubmissionCommandRequest,
  type NegotiationResolutionCommandRequest,
  type ResolveCoordination,
  type ResolveNegotiation,
  type SubmitCoordinationResponse,
} from '../../../application/ports/inbound/coordination-use-case-ports.js';
import {
  CHAT_CLIENT_REGISTRY,
  type ChatClientRegistry,
} from '../../../application/ports/client/chat-client-registry.js';
import {
  CANCEL_PROMPT_RUN,
  type CancelPromptRun,
  type CancelPromptRunRequest,
} from '../../../application/ports/inbound/prompt-run-cancellation-use-case-ports.js';
import {
  INSPECT_RUNTIME,
  type InspectRuntime,
} from '../../../application/ports/inbound/runtime-inspection-use-case-ports.js';
import {
  SETTLE_ROUTING_RECOMMENDATION,
  type RoutingRecommendationSettlementRequest,
  type SettleRoutingRecommendation,
} from '../../../application/ports/inbound/routing-recommendation-use-case-ports.js';
import {
  SEARCH_SESSION_MEMORY,
  type SearchSessionMemory,
  type SessionMemorySearchQuery,
} from '../../../application/ports/inbound/session-memory-use-case-ports.js';
import {
  PARSE_WORKFLOW_MODIFICATION,
  type ParseWorkflowModification,
  type WorkflowModificationParsingRequest,
} from '../../../application/ports/inbound/workflow-modification-use-case-ports.js';
import {
  SUBMIT_PROMPT,
  type SubmitPrompt,
  type SubmitPromptRequest,
} from '../../../application/ports/inbound/prompt-submission-use-case-ports.js';

@WebSocketGateway({ namespace: '/chat', cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(
    @Inject(OPEN_CHAT_SESSION)     private readonly openSession: OpenChatSession,
    @Inject(PUBLISH_MESSAGE)       private readonly publishMessage: PublishMessage,
    @Inject(RECEIVE_INSTRUCTION)   private readonly receiveInstruction: ReceiveInstruction,
    @Inject(HALT_EXECUTION)        private readonly haltExecution: HaltExecution,
    @Inject(CONFIRM_PLAN)          private readonly confirmPlan: ConfirmExecutionPlan,
    @Inject(SUBMIT_ADJUSTMENT)     private readonly submitAdjustment: SubmitAdjustment,
    @Inject(CLOSE_DISCUSSION)      private readonly closeDiscussion: CloseDiscussion,
    @Inject(RESOLVE_NEGOTIATION) private readonly negotiationResolution: ResolveNegotiation,
    @Inject(RESOLVE_COORDINATION) private readonly coordinationResolution: ResolveCoordination,
    @Inject(SUBMIT_COORDINATION_RESPONSE) private readonly coordinationResponse: SubmitCoordinationResponse,
    @Inject(CHAT_CLIENT_REGISTRY) private readonly sockets: ChatClientRegistry,
    @Inject(RESOLVE_WORKSPACE_APPROVAL) private readonly workspaceApprovals: ResolveWorkspaceApproval,
    @Inject(INSPECT_RUNTIME) private readonly runtimeInspection: InspectRuntime,
    @Inject(CANCEL_PROMPT_RUN) private readonly runCancellation: CancelPromptRun,
    @Inject(SETTLE_ROUTING_RECOMMENDATION) private readonly routingRecommendations: SettleRoutingRecommendation,
    @Inject(SEARCH_SESSION_MEMORY) private readonly sessionSearch: SearchSessionMemory,
    @Inject(SUBMIT_PROMPT) private readonly promptSubmission: SubmitPrompt,
    @Inject(PARSE_WORKFLOW_MODIFICATION) private readonly workflowModifications: ParseWorkflowModification,
  ) {}

  handleConnection(client: Socket) {
    this.sockets.register(client);
  }

  handleDisconnect(client: Socket) {
    this.sockets.unregister(client.id);
  }

  @SubscribeMessage('open_session')
  handleOpenSession(
    @MessageBody() request: OpenChatSessionInput,
  ): OpenedChatSession {
    return this.openSession.conduct(request);
  }

  @SubscribeMessage('publish_message')
  handlePublishMessage(
    @MessageBody() request: MessagePublication,
  ): PublishedMessage {
    return this.publishMessage.conduct(request);
  }

  @SubscribeMessage('receive_instruction')
  handleReceiveInstruction(
    @ConnectedSocket() _client: Socket,
    @MessageBody() request: InstructionReception,
  ): InstructionOutcome {
    return this.receiveInstruction.conduct(request);
  }

  @SubscribeMessage('halt_execution')
  handleHaltExecution(
    @MessageBody() request: ExecutionHaltRequest,
  ): ExecutionHaltSettlement {
    return this.haltExecution.conduct(request);
  }

  @SubscribeMessage('confirm_plan')
  handleConfirmPlan(
    @MessageBody() request: ExecutionPlanConfirmation,
  ): ConfirmedExecutionPlan {
    return this.confirmPlan.conduct(request);
  }

  @SubscribeMessage('submit_adjustment')
  handleSubmitAdjustment(@MessageBody() request: AdjustmentSubmission) {
    this.submitAdjustment.conduct(request);
    return { ok: true };
  }

  @SubscribeMessage('close_discussion')
  handleCloseDiscussion(
    @MessageBody() request: DiscussionClosure,
  ): ClosedDiscussion {
    return this.closeDiscussion.conduct(request);
  }

  // 재연결/새로고침 시 클라이언트가 현재 run registry를 복원할 수 있도록 스냅샷 제공.
  @SubscribeMessage('request_run_status')
  handleRequestRunStatus(@ConnectedSocket() client: Socket): void {
    this.runtimeInspection.publishStatus(client);
  }

  @SubscribeMessage('settle_routing_recommendation')
  handleRoutingRecommendationDecision(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: RoutingRecommendationSettlementRequest,
  ): void {
    this.routingRecommendations.settle(client, request);
  }

  @SubscribeMessage('inspect_runtime')
  handleInspectRuntime(@ConnectedSocket() client: Socket): void {
    this.runtimeInspection.publishInspection(client);
  }

  // @session 멘션 검색 — 로컬 세션 저장소(FTS)를 query로 검색해 hit를 돌려준다.
  // FTS는 서버 측 per-workspace SQLite에 있으므로 클라이언트 멘션은 이 라운드트립으로 채운다.
  @SubscribeMessage('search_session')
  async handleSearchSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: SessionMemorySearchQuery,
  ): Promise<void> {
    await this.sessionSearch.publishResults(client, request);
  }

  @SubscribeMessage('resolve_approval')
  async handleResolveApproval(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: WorkspaceApprovalResolutionRequest,
  ): Promise<void> {
    await this.workspaceApprovals.resolve(client, request);
  }

  @SubscribeMessage('resolve_negotiation')
  handleResolveNegotiation(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: NegotiationResolutionCommandRequest,
  ): void {
    this.negotiationResolution.resolveNegotiation(client, request);
  }

  @SubscribeMessage('resolve_coordination')
  handleResolveCoordination(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: CoordinationResolutionCommandRequest,
  ): void {
    this.coordinationResolution.resolveCoordination(client, request);
  }

  @SubscribeMessage('submit_coordination_response')
  handleSubmitCoordinationResponse(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: CoordinationResponseSubmissionCommandRequest,
  ): void {
    this.coordinationResponse.submitResponse(client, request);
  }

  @SubscribeMessage('cancel_run')
  handleCancelRun(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: CancelPromptRunRequest,
  ): void {
    this.runCancellation.cancel(client, request);
  }

  @SubscribeMessage('parse_workflow_modification')
  async handleParseWorkflowModification(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: WorkflowModificationParsingRequest,
  ): Promise<void> {
    await this.workflowModifications.proposeForClient(client, request);
  }

  @SubscribeMessage('send_chat_prompt')
  async handleSendChatPrompt(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: SubmitPromptRequest,
  ): Promise<void> {
    await this.promptSubmission.send(client, request);
  }
}
