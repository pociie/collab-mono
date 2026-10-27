import 'reflect-metadata';
import { Inject, Optional } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type {
  CloseDiscussion,
  ConfirmExecutionPlan,
  DiscussionClosure,
  ExecutionHaltRequest,
  ExecutionHaltSettlement,
  ExecutionPlanConfirmation,
  HaltExecution,
  InstructionOutcome,
  InstructionReception,
  MessagePublication,
  OpenChatSession,
  OpenChatSessionInput,
  OpenedChatSession,
  PublishMessage,
  PublishedMessage,
  ReceiveInstruction,
} from '../../../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  CLOSE_DISCUSSION,
  CONFIRM_PLAN,
  HALT_EXECUTION,
  OPEN_CHAT_SESSION,
  PUBLISH_MESSAGE,
  RECEIVE_INSTRUCTION,
} from '../../../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  CHAT_CLIENT_REGISTRY,
  type ChatClientRegistry,
} from '../../../application/ports/client/chat-client-registry.js';
import {
  SUBMIT_PROMPT,
  type PromptExecutionShape,
  type SubmitPrompt,
  type SubmitPromptRequest,
} from '../../../application/ports/inbound/prompt-submission-use-case-ports.js';
import {
  PARSE_WORKFLOW_MODIFICATION,
  type ParseWorkflowModification,
  type WorkflowModificationParsingRequest,
} from '../../../application/ports/inbound/workflow-modification-use-case-ports.js';
import {
  SUBMIT_CONTEXT_RESPONSE,
  type ContextResponseSubmission,
  type SubmitContextResponse,
} from '../../../application/ports/inbound/context-required-use-case-ports.js';
import {
  GENERATE_MISSION_WORKFLOW_PLAN,
  type GenerateMissionWorkflowPlan,
  type MissionWorkflowPlanningClientRequest,
  type MissionWorkflowPlanningGoal,
  type MissionWorkflowPlanningResult,
} from '../../../application/ports/inbound/mission-workflow-planning-use-case-ports.js';
import {
  createExactCorsOrigin,
  isTrustedSocketOrigin,
  resolveChatGatewayTrustedOrigins,
} from '../../security/exact-origin-policy.js';
import {
  runWithSocketRequestAuthority,
  type VerifiedSocketSubject,
} from '../../security/socket-request-authority-context.js';
import {
  CHAT_GATEWAY_SECURITY_OPTIONS,
  type ChatGatewaySecurityOptions,
} from '../../security/chat-gateway-security-contract.js';
import {
  CHAT_SOCKET_SESSION_AUTHORITY,
  readCollabSessionCookie,
  type SocketSessionAuthorityResolver,
} from './security/admin-session-authority-resolver.js';
const decoratorTrustedOrigins = resolveChatGatewayTrustedOrigins();

type SafeSocketFailureCode =
  | 'auth.unauthenticated'
  | 'auth.forbidden'
  | 'resource.not-found'
  | 'internal.unavailable';

interface SocketAuthorityState {
  readonly opaqueSession: string;
  subject: VerifiedSocketSubject;
}

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    credentials: true,
    origin: createExactCorsOrigin(decoratorTrustedOrigins),
  },
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly socketAuthorities = new WeakMap<Socket, SocketAuthorityState>();
  private readonly channelOwners = new Map<string, string>();
  private readonly executionOwners = new Map<string, string>();

  constructor(
    @Inject(OPEN_CHAT_SESSION) private readonly openSession: OpenChatSession,
    @Inject(PUBLISH_MESSAGE) private readonly publishMessage: PublishMessage,
    @Inject(RECEIVE_INSTRUCTION) private readonly receiveInstruction: ReceiveInstruction,
    @Inject(HALT_EXECUTION) private readonly haltExecution: HaltExecution,
    @Inject(CONFIRM_PLAN) private readonly confirmPlan: ConfirmExecutionPlan,
    @Inject(CLOSE_DISCUSSION) private readonly closeDiscussion: CloseDiscussion,
    @Inject(CHAT_CLIENT_REGISTRY) private readonly sockets: ChatClientRegistry,
    @Inject(SUBMIT_PROMPT) private readonly promptSubmission: SubmitPrompt,
    @Inject(PARSE_WORKFLOW_MODIFICATION)
    private readonly workflowModifications: ParseWorkflowModification,
    @Inject(CHAT_SOCKET_SESSION_AUTHORITY)
    private readonly sessionAuthority: SocketSessionAuthorityResolver,
    @Inject(CHAT_GATEWAY_SECURITY_OPTIONS)
    private readonly security: ChatGatewaySecurityOptions,
    @Inject(SUBMIT_CONTEXT_RESPONSE)
    private readonly submitContextResponse: SubmitContextResponse,
    @Optional()
    @Inject(GENERATE_MISSION_WORKFLOW_PLAN)
    private readonly missionWorkflowPlanning?: GenerateMissionWorkflowPlan,
  ) {}

  afterInit(server: Server): void {
    server.use((client, next) => {
      void this.authenticateHandshake(client)
        .then(() => next())
        .catch(error => next(handshakeFailure(error)));
    });
  }

  handleConnection(client: Socket): void {
    if (!this.socketAuthorities.has(client)) {
      client.disconnect(true);
      return;
    }
    this.sockets.register(client);
  }

  handleDisconnect(client: Socket): void {
    this.socketAuthorities.delete(client);
    this.sockets.unregister(client.id);
  }

  @SubscribeMessage('open_session')
  handleOpenSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: OpenChatSessionInput,
  ): Promise<OpenedChatSession> {
    return this.authorizedEvent(client, subject => {
      const channelId = safeIdentifier(request?.id);
      this.requireOwnedOrUnclaimed(this.channelOwners, channelId, subject.principalId);
      const opened = this.openSession.conduct({
        ...request,
        id: channelId,
        participantIds: [subject.principalId],
      });
      this.channelOwners.set(channelId, subject.principalId);
      return opened;
    });
  }

  @SubscribeMessage('publish_message')
  handlePublishMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: MessagePublication,
  ): Promise<PublishedMessage> {
    return this.authorizedEvent(client, subject => {
      this.requireOwner(this.channelOwners, request?.channelId, subject.principalId);
      return this.publishMessage.conduct({ ...request, authorId: subject.principalId });
    });
  }

  @SubscribeMessage('receive_instruction')
  handleReceiveInstruction(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: InstructionReception,
  ): Promise<InstructionOutcome> {
    return this.authorizedEvent(client, subject => {
      this.requireOwner(this.channelOwners, request?.channelId, subject.principalId);
      const outcome = this.receiveInstruction.conduct({
        ...request,
        authorId: subject.principalId,
      });
      this.executionOwners.set(outcome.executionId, subject.principalId);
      return outcome;
    });
  }

  @SubscribeMessage('halt_execution')
  handleHaltExecution(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: ExecutionHaltRequest,
  ): Promise<ExecutionHaltSettlement> {
    return this.authorizedEvent(client, subject => {
      this.requireOwner(this.executionOwners, request?.executionId, subject.principalId);
      return this.haltExecution.conduct({
        executionId: request.executionId,
        requestedBy: subject.principalId,
      });
    });
  }

  @SubscribeMessage('confirm_plan')
  handleConfirmPlan(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: ExecutionPlanConfirmation,
  ) {
    return this.authorizedEvent(client, subject => {
      this.requireOwner(this.executionOwners, request?.executionId, subject.principalId);
      return this.confirmPlan.conduct({
        executionId: request.executionId,
        confirmingUserId: subject.principalId,
      });
    });
  }

  @SubscribeMessage('submit_adjustment')
  handleSubmitAdjustment(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('close_discussion')
  handleCloseDiscussion(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: DiscussionClosure,
  ) {
    return this.authorizedEvent(client, subject => {
      this.requireOwner(this.channelOwners, request?.channelId, subject.principalId);
      return this.closeDiscussion.conduct(request);
    });
  }

  @SubscribeMessage('parse_workflow_modification')
  handleParseWorkflowModification(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: WorkflowModificationParsingRequest,
  ): Promise<void> {
    return this.authorizedEvent(client, async subject => {
      const teamId = this.requireWritableTeam(subject, request?.teamId);
      this.requireTenantSafeWorkflowModification(request);
      await this.workflowModifications.proposeForClient(client, {
        ...request,
        teamId,
        userId: subject.principalId,
      });
    });
  }

  @SubscribeMessage('send_chat_prompt')
  handleSendChatPrompt(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: SubmitPromptRequest,
  ): Promise<void> {
    return this.authorizedEvent(client, async subject => {
      const teamId = this.requireWritableTeam(subject, request?.teamId);
      this.requireTenantSafePrompt(request);
      await this.promptSubmission.send(client, {
        ...request,
        teamId,
        userId: subject.principalId,
      });
    });
  }

  @SubscribeMessage('request_mission_workflow_plan')
  handleRequestMissionWorkflowPlan(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: MissionWorkflowPlanningClientRequest,
  ): Promise<MissionWorkflowPlanningResult> {
    return this.authorizedEvent(client, async subject => {
      if (!this.missionWorkflowPlanning) throw new Error('mission_workflow_planning_unavailable');
      const validated = missionWorkflowPlanningRequest(request);
      const teamId = this.requireWritableTeam(subject, validated.teamId);
      return this.missionWorkflowPlanning.conduct({
        ...validated,
        teamId,
        userId: subject.principalId,
      });
    });
  }

  @SubscribeMessage('submit_context_response')
  handleSubmitContextResponse(
    @ConnectedSocket() client: Socket,
    @MessageBody() request: ContextResponseSubmission,
  ): Promise<void> {
    return this.authorizedEvent(client, async () => {
      const validated = contextResponseRequest(request);
      await this.submitContextResponse.conduct({
        connectionId: client.id,
        contextRequestId: validated.contextRequestId,
        requestRefId: validated.requestRefId,
        disposition: validated.disposition,
        ...(validated.content ? { content: validated.content } : {}),
      });
    });
  }

  @SubscribeMessage('request_run_status')
  handleRequestRunStatus(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('settle_routing_recommendation')
  handleRoutingRecommendationDecision(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('inspect_runtime')
  handleInspectRuntime(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('search_session')
  handleSearchSession(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('resolve_approval')
  handleResolveApproval(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('resolve_negotiation')
  handleResolveNegotiation(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('resolve_coordination')
  handleResolveCoordination(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('submit_coordination_response')
  handleSubmitCoordinationResponse(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  @SubscribeMessage('cancel_run')
  handleCancelRun(@ConnectedSocket() client: Socket): Promise<never> {
    return this.rejectUnownedEvent(client);
  }

  private async authenticateHandshake(client: Socket): Promise<void> {
    if (!isTrustedSocketOrigin(client.handshake.headers.origin, this.security.trustedOrigins)) {
      throw safeSocketException('auth.forbidden');
    }
    const opaqueSession = readCollabSessionCookie(client.handshake.headers.cookie);
    if (!opaqueSession) throw safeSocketException('auth.unauthenticated');
    const resolution = await this.sessionAuthority.resolve(opaqueSession);
    if (resolution.outcome !== 'authenticated') {
      throw safeSocketException('auth.unauthenticated');
    }
    this.socketAuthorities.set(client, {
      opaqueSession,
      subject: resolution.subject,
    });
  }

  private async authorizedEvent<T>(
    client: Socket,
    work: (subject: VerifiedSocketSubject) => T | Promise<T>,
  ): Promise<T> {
    const current = this.socketAuthorities.get(client);
    if (!current) return this.disconnectUnauthenticated(client);

    let resolution;
    try {
      resolution = await this.sessionAuthority.resolve(current.opaqueSession);
    } catch {
      return this.disconnectUnauthenticated(client);
    }
    if (
      resolution.outcome !== 'authenticated' ||
      resolution.subject.principalId !== current.subject.principalId
    ) {
      return this.disconnectUnauthenticated(client);
    }
    current.subject = resolution.subject;
    try {
      return await runWithSocketRequestAuthority(
        {
          ...resolution.subject,
          opaqueSession: current.opaqueSession,
        },
        () => work(resolution.subject),
      );
    } catch (error) {
      const safeCode = safeSocketFailureCode(error);
      if (safeCode) throw safeSocketException(safeCode);
      throw safeSocketException('internal.unavailable');
    }
  }

  private disconnectUnauthenticated(client: Socket): never {
    this.socketAuthorities.delete(client);
    if (typeof client.disconnect === 'function') client.disconnect(true);
    throw safeSocketException('auth.unauthenticated');
  }

  private rejectUnownedEvent(client: Socket): Promise<never> {
    return this.authorizedEvent(client, () => {
      throw safeSocketException('resource.not-found');
    });
  }

  private requireOwner(
    owners: ReadonlyMap<string, string>,
    resourceId: unknown,
    principalId: string,
  ): void {
    const id = safeIdentifier(resourceId);
    if (owners.get(id) !== principalId) throw safeSocketException('resource.not-found');
  }

  private requireOwnedOrUnclaimed(
    owners: ReadonlyMap<string, string>,
    resourceId: string,
    principalId: string,
  ): void {
    const owner = owners.get(resourceId);
    if (owner !== undefined && owner !== principalId) {
      throw safeSocketException('resource.not-found');
    }
  }

  private requireWritableTeam(subject: VerifiedSocketSubject, teamId: unknown): string {
    const normalizedTeamId = safeIdentifier(teamId);
    const membership = subject.memberships.find(candidate => candidate.teamId === normalizedTeamId);
    if (!membership) throw safeSocketException('resource.not-found');
    if (membership.role === 'observer') throw safeSocketException('auth.forbidden');
    return normalizedTeamId;
  }

  private requireTenantSafePrompt(request: SubmitPromptRequest): void {
    if (
      !isRecord(request) ||
      typeof request.content !== 'string' ||
      request.content.length > 1024 * 1024 ||
      !Array.isArray(request.history) ||
      request.history.length > 500 ||
      request.workspacePath !== undefined ||
      !isTenantSafeExecutionShape(request.executionShape) ||
      (request.attachments !== undefined &&
        (!Array.isArray(request.attachments) || request.attachments.length > 0))
    ) {
      throw safeSocketException('resource.not-found');
    }
    if (request.contextRefs === undefined) return;
    if (
      !Array.isArray(request.contextRefs) ||
      request.contextRefs.length > 500 ||
      request.contextRefs.some(ref => !isTenantSafePromptContextRef(ref))
    ) {
      throw safeSocketException('resource.not-found');
    }
  }

  private requireTenantSafeWorkflowModification(request: WorkflowModificationParsingRequest): void {
    if (
      !isRecord(request) ||
      typeof request.text !== 'string' ||
      request.text.length > 1024 * 1024 ||
      !Array.isArray(request.stepContext) ||
      request.stepContext.length > 1_000
    ) {
      throw safeSocketException('resource.not-found');
    }
  }
}

function isTenantSafePromptContextRef(value: unknown): boolean {
  if (!isRecord(value) || (value.kind !== 'chat_message' && value.kind !== 'mission_doc')) {
    return false;
  }
  if (value.kind === 'mission_doc') {
    return (
      value.body === undefined ||
      (typeof value.body === 'string' && value.body.length <= 256 * 1024)
    );
  }
  return typeof value.content === 'string' && value.content.length <= 256 * 1024;
}

const VALUE_SAFE_EXECUTION_REF = /^[A-Za-z0-9][A-Za-z0-9._:/@+-]*$/;

function isTenantSafeExecutionShape(value: unknown): value is PromptExecutionShape | undefined {
  if (value === undefined) return true;
  if (!isRecord(value) || typeof value.kind !== 'string') return false;
  if (value.kind === 'direct_response') return hasExactKeys(value, ['kind']);
  if (value.kind === 'sourced_inspection') {
    return value.mutationIntent === 'none' && hasExactKeys(value, ['kind', 'mutationIntent']);
  }
  if (value.kind === 'bounded_task') {
    return (
      isValueSafeExecutionRef(value.primaryTaskBoundaryRef) &&
      isValueSafeExecutionRef(value.outputContractRef) &&
      hasExactKeys(value, ['kind', 'primaryTaskBoundaryRef', 'outputContractRef'])
    );
  }
  return false;
}

function isValueSafeExecutionRef(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 256 && VALUE_SAFE_EXECUTION_REF.test(value);
}

function hasExactKeys(value: Record<string, unknown>, expected: readonly string[]): boolean {
  const keys = Object.keys(value);
  return keys.length === expected.length && expected.every(key => keys.includes(key));
}

function safeIdentifier(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length < 1 ||
    value.length > 200 ||
    [...value].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  ) {
    throw safeSocketException('resource.not-found');
  }
  return value;
}

function missionWorkflowPlanningRequest(
  value: unknown,
): MissionWorkflowPlanningClientRequest {
  if (!isRecord(value) || !Array.isArray(value.goals) || value.goals.length > 200) {
    throw safeSocketException('resource.not-found');
  }
  if (!isRecord(value.mission)) throw safeSocketException('resource.not-found');
  return {
    requestId: safeIdentifier(value.requestId),
    teamId: safeIdentifier(value.teamId),
    missionId: safeIdentifier(value.missionId),
    mission: {
      title: safeBoundedText(value.mission.title, 500),
      purpose: optionalBoundedText(value.mission.purpose, 4_000),
      deliverable: optionalBoundedText(value.mission.deliverable, 4_000),
      dependencies: optionalBoundedText(value.mission.dependencies, 4_000),
      completionCriteria: optionalBoundedText(value.mission.completionCriteria, 4_000),
      validation: optionalBoundedText(value.mission.validation, 4_000),
      stopConditions: optionalBoundedText(value.mission.stopConditions, 4_000),
    },
    goals: value.goals.map(missionWorkflowGoal),
  };
}

function missionWorkflowGoal(value: unknown): MissionWorkflowPlanningGoal {
  if (!isRecord(value) || !Array.isArray(value.suggestedAgentKinds)) {
    throw safeSocketException('resource.not-found');
  }
  const suggestedAgentKinds = value.suggestedAgentKinds.map(item => safeIdentifier(item));
  if (suggestedAgentKinds.length > 50) throw safeSocketException('resource.not-found');
  const dependsOn = value.dependsOn;
  if (dependsOn !== undefined && !Array.isArray(dependsOn)) {
    throw safeSocketException('resource.not-found');
  }
  const effectClaims = value.effectClaims;
  if (effectClaims !== undefined && !Array.isArray(effectClaims)) {
    throw safeSocketException('resource.not-found');
  }
  return {
    goalId: safeIdentifier(value.goalId),
    title: safeBoundedText(value.title, 1_000),
    category: safeBoundedText(value.category, 200),
    suggestedAgentKinds,
    purpose: optionalBoundedText(value.purpose, 4_000),
    deliverable: optionalBoundedText(value.deliverable, 4_000),
    dependencies: optionalBoundedText(value.dependencies, 4_000),
    completionCriteria: optionalBoundedText(value.completionCriteria, 4_000),
    validation: optionalBoundedText(value.validation, 4_000),
    stopConditions: optionalBoundedText(value.stopConditions, 4_000),
    dependsOn: dependsOn?.map(item => safeIdentifier(item)),
    effectClaims: effectClaims?.map(claim => {
      if (!isRecord(claim)) throw safeSocketException('resource.not-found');
      if (claim.mode !== 'read' && claim.mode !== 'write' && claim.mode !== 'exclusive') {
        throw safeSocketException('resource.not-found');
      }
      return { resource: safeBoundedText(claim.resource, 500), mode: claim.mode };
    }),
  };
}

function safeBoundedText(value: unknown, maximumLength: number): string {
  if (typeof value !== 'string' || value.length < 1 || value.length > maximumLength) {
    throw safeSocketException('resource.not-found');
  }
  return value;
}

function optionalBoundedText(value: unknown, maximumLength: number): string | undefined {
  if (value === undefined) return undefined;
  return safeBoundedText(value, maximumLength);
}

function contextResponseRequest(value: unknown): ContextResponseSubmission {
  if (!isRecord(value)) throw safeSocketException('resource.not-found');
  const contextRequestId = safeIdentifier(value.contextRequestId);
  const requestRefId = safeIdentifier(value.requestRefId);
  const disposition = value.disposition;
  if (
    disposition !== 'provided' &&
    disposition !== 'insufficient_information' &&
    disposition !== 'defer' &&
    disposition !== 'decline'
  ) {
    throw safeSocketException('resource.not-found');
  }
  const content = value.content;
  if (
    (content !== undefined && (typeof content !== 'string' || content.length > 16_000)) ||
    (disposition === 'provided' && (typeof content !== 'string' || !content.trim()))
  ) {
    throw safeSocketException('resource.not-found');
  }
  return {
    contextRequestId,
    requestRefId,
    disposition,
    ...(typeof content === 'string' && content.trim() ? { content: content.trim() } : {}),
  };
}

function safeSocketException(code: SafeSocketFailureCode): WsException {
  return new WsException({
    code,
    message: code,
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeSocketFailureCode(error: unknown): SafeSocketFailureCode | undefined {
  if (!(error instanceof WsException)) return undefined;
  const payload = error.getError();
  if (!isRecord(payload)) return undefined;
  if (payload.code === 'auth.unauthenticated') return payload.code;
  if (payload.code === 'auth.forbidden') return payload.code;
  if (payload.code === 'resource.not-found') return payload.code;
  if (payload.code === 'internal.unavailable') return payload.code;
  return undefined;
}

function handshakeFailure(error: unknown): Error {
  const code =
    error instanceof WsException
      ? ((error.getError() as { code?: unknown }).code ?? 'auth.unauthenticated')
      : 'auth.unauthenticated';
  const safeCode = code === 'auth.forbidden' ? code : 'auth.unauthenticated';
  const failure = new Error(safeCode);
  Object.assign(failure, { data: { code: safeCode, message: safeCode } });
  return failure;
}
