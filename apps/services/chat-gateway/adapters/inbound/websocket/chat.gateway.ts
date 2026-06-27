import 'reflect-metadata';
import { Inject } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import {
  WebSocketGateway, WebSocketServer,
  SubscribeMessage, MessageBody, ConnectedSocket,
  OnGatewayConnection, OnGatewayDisconnect,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type {
  OpenChatSession, PublishMessage, ReceiveInstruction,
  HaltExecution, ConfirmExecutionPlan, SubmitAdjustment, CloseDiscussion,
} from '@collab/feature-conversation';
import {
  CLOSE_DISCUSSION,
  CONFIRM_PLAN,
  HALT_EXECUTION,
  OPEN_CHAT_SESSION,
  PUBLISH_MESSAGE,
  RECEIVE_INSTRUCTION,
  SUBMIT_ADJUSTMENT,
} from '../../../composition/chat-gateway.tokens.js';
import {
  sessionPersistenceFor,
} from '../../../application/services/session/session-persistence.js';
import type {
  PendingWorkspaceApproval,
} from '../../../application/services/types.js';
import { ApprovalRegistryService } from '../../../application/use-cases/approvals/approval-registry.service.js';
import { WorkspaceApprovalWorkflowService } from '../../../application/use-cases/approvals/workspace-approval-workflow.service.js';
import {
  ChatPromptWorkflowService,
  type ChatPromptDryRunDto,
  type ChatPromptDryRunResult,
  type SendChatPromptDto,
} from '../../../application/use-cases/chat-prompt/chat-prompt-workflow.service.js';
import { ChatSocketEmitterService } from '../../outbound/socket/chat-socket-emitter.service.js';
import { RunRegistryService } from '../../../application/use-cases/chat-prompt/run-registry.service.js';
import {
  WorkflowModificationService,
  type StepContextDto,
} from '../../../application/use-cases/workflow-modification/workflow-modification.service.js';
import { ResolveWorkspaceApprovalCommand } from '../cqrs/commands/resolve-workspace-approval.command.js';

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
    private readonly commandBus: CommandBus,
    private readonly approvals: ApprovalRegistryService,
    private readonly sockets: ChatSocketEmitterService,
    private readonly workspaceApprovals: WorkspaceApprovalWorkflowService,
    private readonly runs: RunRegistryService,
    private readonly chatPrompts: ChatPromptWorkflowService,
    private readonly workflowModifications: WorkflowModificationService,
  ) {}

  handleConnection(client: Socket) {
    this.sockets.register(client);
    client.emit('connected', { socketId: client.id });
  }

  handleDisconnect(client: Socket) {
    this.sockets.unregister(client.id);
  }

  @SubscribeMessage('open_session')
  handleOpenSession(@MessageBody() dto: Parameters<OpenChatSession['conduct']>[0]) {
    return this.openSession.conduct(dto);
  }

  @SubscribeMessage('publish_message')
  handlePublishMessage(@MessageBody() dto: Parameters<PublishMessage['conduct']>[0]) {
    return this.publishMessage.conduct(dto);
  }

  @SubscribeMessage('receive_instruction')
  handleReceiveInstruction(
    @ConnectedSocket() _client: Socket,
    @MessageBody() dto: Parameters<ReceiveInstruction['conduct']>[0],
  ) {
    return this.receiveInstruction.conduct(dto);
  }

  @SubscribeMessage('halt_execution')
  handleHaltExecution(@MessageBody() dto: Parameters<HaltExecution['conduct']>[0]) {
    return this.haltExecution.conduct(dto);
  }

  @SubscribeMessage('confirm_plan')
  handleConfirmPlan(@MessageBody() dto: Parameters<ConfirmExecutionPlan['conduct']>[0]) {
    return this.confirmPlan.conduct(dto);
  }

  @SubscribeMessage('submit_adjustment')
  handleSubmitAdjustment(@MessageBody() dto: Parameters<SubmitAdjustment['conduct']>[0]) {
    this.submitAdjustment.conduct(dto);
    return { ok: true };
  }

  @SubscribeMessage('close_discussion')
  handleCloseDiscussion(@MessageBody() dto: Parameters<CloseDiscussion['conduct']>[0]) {
    return this.closeDiscussion.conduct(dto);
  }

  // 재연결/새로고침 시 클라이언트가 현재 run registry를 복원할 수 있도록 스냅샷 제공.
  @SubscribeMessage('request_run_status')
  handleRequestRunStatus(@ConnectedSocket() client: Socket): void {
    client.emit('run_status_snapshot', {
      snapshot: this.runs.statusSnapshot(this.approvals.pendingApprovals()),
    });
  }

  // @session 멘션 검색 — 로컬 세션 저장소(FTS)를 query로 검색해 hit를 돌려준다.
  // FTS는 서버 측 per-workspace SQLite에 있으므로 클라이언트 멘션은 이 라운드트립으로 채운다.
  @SubscribeMessage('search_session')
  async handleSearchSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { queryId: string; query: string; workspacePath?: string },
  ): Promise<void> {
    const query = dto.query?.trim();
    const persist = sessionPersistenceFor({ workspacePath: dto.workspacePath });
    if (!query || !persist) {
      client.emit('session_search_results', { queryId: dto.queryId, hits: [] });
      return;
    }
    const hits = await persist.store
      .search({ sessionId: persist.sessionId, query, kinds: ['message', 'run_output'], limit: 8 })
      .catch(() => []);
    client.emit('session_search_results', { queryId: dto.queryId, hits });
  }

  private async applyApprovedWorkspaceEdit(
    client: Socket,
    pending: PendingWorkspaceApproval,
  ): Promise<void> {
    await this.workspaceApprovals.accept(client, pending, {
      getSubAgentRun: id => this.runs.getSubAgentRun(id),
      getOrchestratorRun: id => this.runs.getOrchestratorRun(id),
      isCancelled: (...runs) => this.runs.isCancelled(...runs),
      updateSubAgentRun: (runClient, run, patch) => this.runs.updateSubAgentRun(runClient, run, patch),
      updateOrchestratorRun: (runClient, run, patch) => this.runs.updateOrchestratorRun(runClient, run, patch),
      emitRunTrace: (runClient, event) => this.runs.emitRunTrace(runClient, event),
      maybeEmitConsensusTrace: (runClient, run) => this.runs.maybeEmitConsensusTrace(runClient, run),
    });
  }

  @SubscribeMessage('resolve_approval')
  async handleResolveApproval(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { approvalId: string; approved: boolean },
  ): Promise<void> {
    const resolution = await this.commandBus.execute(
      new ResolveWorkspaceApprovalCommand({
        approvalId: dto.approvalId,
        approved: dto.approved,
        resolvedAt: Date.now(),
      }),
    );
    if (resolution.outcome === 'missing') return;

    if (!dto.approved) {
      const rejected = resolution.approval;
      const pending = resolution.pending;
      this.workspaceApprovals.reject(client, rejected, pending, {
        getSubAgentRun: id => this.runs.getSubAgentRun(id),
        getOrchestratorRun: id => this.runs.getOrchestratorRun(id),
        isCancelled: (...runs) => this.runs.isCancelled(...runs),
        updateSubAgentRun: (runClient, run, patch) => this.runs.updateSubAgentRun(runClient, run, patch),
        updateOrchestratorRun: (runClient, run, patch) => this.runs.updateOrchestratorRun(runClient, run, patch),
        emitRunTrace: (runClient, event) => this.runs.emitRunTrace(runClient, event),
        maybeEmitConsensusTrace: (runClient, run) => this.runs.maybeEmitConsensusTrace(runClient, run),
      });
      return;
    }

    await this.applyApprovedWorkspaceEdit(client, resolution.pending);
  }

  @SubscribeMessage('cancel_run')
  handleCancelRun(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { runId: string },
  ): void {
    const orchestratorRun = this.runs.getOrchestratorRun(dto.runId);
    const subAgentRun = this.runs.getSubAgentRun(dto.runId);
    if (!orchestratorRun && !subAgentRun) return;

    const now = Date.now();
    let cancelledRequestRefId: string | undefined;
    if (orchestratorRun) {
      cancelledRequestRefId = orchestratorRun.requestRefId;
      this.runs.markCancelled(orchestratorRun.id);
      const next = this.runs.updateOrchestratorRun(client, orchestratorRun, {
        status: 'cancelled',
        completedAt: now,
        finalAnswer: '사용자가 작업을 중단했습니다.',
      });
      for (const subId of next.subAgentRunIds) {
        const sub = this.runs.getSubAgentRun(subId);
        if (!sub || sub.status === 'completed' || sub.status === 'failed') continue;
        this.runs.markCancelled(sub.id);
        this.runs.updateSubAgentRun(client, sub, {
          status: 'cancelled',
          completedAt: now,
          output: { kind: 'error', summary: '사용자가 작업을 중단했습니다.' },
        });
      }
    }
    if (subAgentRun) {
      this.runs.markCancelled(subAgentRun.id);
      this.runs.updateSubAgentRun(client, subAgentRun, {
        status: 'cancelled',
        completedAt: now,
        output: { kind: 'error', summary: '사용자가 작업을 중단했습니다.' },
      });
      const parent = this.runs.getOrchestratorRun(subAgentRun.orchestratorRunId);
      if (parent && parent.status !== 'completed' && parent.status !== 'failed') {
        cancelledRequestRefId = parent.requestRefId;
        this.runs.markCancelled(parent.id);
        this.runs.updateOrchestratorRun(client, parent, {
          status: 'cancelled',
          completedAt: now,
          finalAnswer: '사용자가 작업을 중단했습니다.',
        });
      }
    }

    for (const approval of this.approvals.cancelWorkspaceApprovalsForRun({ runId: dto.runId, resolvedAt: now })) {
      client.emit('approval_updated', { approval });
    }

    if (cancelledRequestRefId) {
      const requestRef = this.chatPrompts.requestRefById(cancelledRequestRefId);
      const taskRef = this.chatPrompts.taskRefByRequestId(cancelledRequestRefId);
      client.emit('chat_reply_error', {
        message: '사용자가 작업을 중단했습니다.',
        requestRef,
        taskRef: taskRef ? { ...taskRef, status: 'failed' } : undefined,
      });
    }
  }

  @SubscribeMessage('parse_workflow_modification')
  async handleParseWorkflowModification(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { teamId: string; userId: string; text: string; stepContext: StepContextDto[] },
  ): Promise<void> {
    try {
      const modification = await this.workflowModifications.propose(dto);
      client.emit('workflow_modification_proposed', { modification });
    } catch {
      client.emit('workflow_modification_proposed', { modification: null });
    }
  }

  @SubscribeMessage('dry_run_chat_prompt')
  async handleDryRunChatPrompt(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: ChatPromptDryRunDto,
  ): Promise<ChatPromptDryRunResult> {
    const result = await this.chatPrompts.dryRun(dto);
    client.emit('chat_prompt_dry_run', result);
    return result;
  }

  @SubscribeMessage('send_chat_prompt')
  async handleSendChatPrompt(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: SendChatPromptDto,
  ): Promise<void> {
    await this.chatPrompts.send(client, dto);
  }
}
