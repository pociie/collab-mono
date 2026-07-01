import { Inject, Injectable } from '@nestjs/common';
import type { Socket } from 'socket.io';
import { createRouteInstructionRequestUseCase } from '@collab/feature-conversation';
import type { ConversationInstructionRoute } from '@collab/feature-conversation';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  EvaluateContextSufficiency,
  WorkflowAIToolPolicy,
} from '@collab/feature-agent-runtime';
import {
  authAliasesForModelProvider,
  budgetItemsFromRuntimeContext,
  compactChatRuntimeContextRefs,
  computeBudgetReport,
  confidenceTransitionSummary,
  createChatRuntimeManifestSnapshot,
  createEvaluateContextSufficiencyUseCase,
  createEvaluateExecutionConfidenceUseCase,
  createGenerateAgentReplyUseCase,
  createGenerateStructuredOutputUseCase,
  createInspectContextUseCase,
  inferChatRuntimeTaskClass,
  resolveChatRuntimeToolPolicy,
  selectRuntimeAgentClaim,
  summarizeAgentRuntimeProfile,
  traceStatusForConfidenceDecision,
} from '@collab/feature-agent-runtime';
import type { ContextRequestIntent } from '@collab/feature-agent-runtime';
import type {
  CollabAgentEntryDto,
  LocalWorkflowDeclarationDto,
  TeamModelSettings,
} from '../../ports/outbound/chat-prompt-ports.js';
import { ApprovalRegistryService } from '../approvals/approval-registry.service.js';
import { hydrateChatContextRefs } from '../../services/context/context-hydration.js';
import { resolveChatWorkspacePath } from '../../services/context/workspace-path.js';
import { friendlyAIErrorMessage } from '../../services/errors.js';
import {
  chatSystemPrompt,
  statusReportPrompt,
  withContextRefs,
  workspaceEditPrompt,
} from '../../services/prompt/chat-prompt-composer.js';
import { RunRegistryService } from './run-registry.service.js';
import { sessionPersistenceFor } from '../../services/session/session-persistence.js';
import type {
  ApprovalRequestDto,
  ChatContextRefDto,
  ChatRequestRefDto,
  ChatTaskRefDto,
  OrchestratorRunDto,
  RuntimeManifestSnapshotDto,
  SubAgentRunDto,
  WorkspaceEditPlan,
} from '../../services/types.js';
import {
  synthesizeApprovalPatch,
  WORKSPACE_EDIT_PLAN_SCHEMA,
} from '../../services/workspace-edit/workspace-edit-plan.js';
import type {
  AgentRuntimeProfileReader,
  ChatContextReviewerFactory,
  ChatPromptClientPublisher,
  ModelClientFactory,
  TeamModelSettingsReader,
  WorkspaceDocumentReader,
} from '../../ports/outbound/chat-prompt-ports.js';
import {
  AGENT_RUNTIME_PROFILE_READER,
  CHAT_CONTEXT_REVIEWER_FACTORY,
  CHAT_PROMPT_CLIENT_PUBLISHER,
  MODEL_CLIENT_FACTORY,
  TEAM_MODEL_SETTINGS_READER,
  WORKSPACE_DOCUMENT_READER,
} from '../../ports/outbound/chat-prompt-ports.js';

const inspectContextUseCase = createInspectContextUseCase();
const evaluateExecutionConfidenceUseCase = createEvaluateExecutionConfidenceUseCase();
const routeInstructionRequestUseCase = createRouteInstructionRequestUseCase();

type DryRunRoute = ConversationInstructionRoute;
type ConfidenceLowActionDto = NonNullable<LocalWorkflowDeclarationDto['confidencePolicy']>['lowConfidenceAction'];

export type ChatPromptDryRunDto = {
  teamId: string;
  userId: string;
  content: string;
  providerId?: string;
  model?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  attachments?: { path: string; name: string; content?: string }[];
  contextRefs?: ChatContextRefDto[];
  workspacePath?: string;
  requestRef?: ChatRequestRefDto;
};

export type SendChatPromptDto = ChatPromptDryRunDto & {
  history: { role: 'user' | 'assistant'; content: string }[];
  taskRef?: ChatTaskRefDto;
};

type ChatPromptDryRunSuccessResult = {
  ok: true;
  mode: 'dry-run';
  route: DryRunRoute;
  requestRef: ChatRequestRefDto;
  requiresApproval: boolean;
  toolPolicy: WorkflowAIToolPolicy;
  contextRefCount: number;
  attachmentCount: number;
  expectedEvents: string[];
  notes: string[];
};

type ChatPromptDryRunErrorResult = {
  ok: false;
  mode: 'dry-run';
  route: DryRunRoute;
  requestRef: ChatRequestRefDto;
  error: string;
  expectedEvents: string[];
  notes: string[];
};

export type ChatPromptDryRunResult = ChatPromptDryRunSuccessResult | ChatPromptDryRunErrorResult;

type RuntimeAgentClaim = ChatRuntimeAgentClaim<CollabAgentEntryDto>;

function runId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function replyChunks(text: string): string[] {
  const chunks = text.match(/[\s\S]{1,180}/g) ?? [];
  return chunks.length > 0 ? chunks : [text];
}

function intentForRoute(route: DryRunRoute): ContextRequestIntent {
  return route === 'workspace_edit_plan' ? 'workspace_edit' : route;
}

function confidenceAgentCandidates(entries: readonly CollabAgentEntryDto[]): {
  id: string;
  role?: string;
  scope?: readonly string[];
}[] {
  return entries
    .filter(entry => entry.agent.id)
    .map(entry => ({
      id: entry.agent.id,
      role: entry.agent.scope?.[0],
      scope: entry.agent.scope,
    }));
}

function createManifestSnapshot(
  client: Socket,
  runs: RunRegistryService,
  subAgentRun: SubAgentRunDto,
  input: {
    providerId?: string;
    model?: string;
    workspacePath?: string;
    toolPolicy: WorkflowAIToolPolicy;
    agentRuntimeProfile?: AgentRuntimeUserProfile;
    claimedAgent?: CollabAgentEntryDto;
    agentCandidates?: readonly CollabAgentEntryDto[];
    contextRefs?: readonly ChatContextRefDto[];
    handoffFlow?: LocalWorkflowDeclarationDto;
    intent?: ContextRequestIntent;
    evaluateSufficiency?: EvaluateContextSufficiency;
    userRequest?: string;
  },
): RuntimeManifestSnapshotDto {
  const profile = input.agentRuntimeProfile;
  const agent = input.claimedAgent?.agent;
  const manifest = createChatRuntimeManifestSnapshot({
    id: runId('manifest'),
    runId: subAgentRun.id,
    providerId: input.providerId,
    model: input.model,
    workspacePath: input.workspacePath,
    instructions: chatSystemPrompt(input.workspacePath),
    toolPolicy: input.toolPolicy,
    agent,
    contextRefs: input.contextRefs,
    handoffFlow: input.handoffFlow,
    agentRuntimeProfile: profile,
  }) as RuntimeManifestSnapshotDto;
  runs.recordManifestSnapshot(client, manifest);
  const budgetReport = computeBudgetReport(budgetItemsFromRuntimeContext(input.contextRefs, agent?.instructions));
  const inspection = inspectContextUseCase.conduct({
    requestRefId: subAgentRun.orchestratorRunId,
    runId: subAgentRun.id,
    agentRole: 'sub_agent',
    model: input.model,
    toolPolicy: input.toolPolicy,
    loadedContext: manifest.loadedContext ?? [],
    handoff: manifest.handoff,
    budgetReport,
    intent: input.intent,
  });
  runs.emitRunTrace(client, {
    runId: subAgentRun.id,
    runKind: 'sub_agent',
    type: 'context_inspection',
    status: inspection.status === 'insufficient' ? 'failed' : inspection.status === 'warning' ? 'running' : 'success',
    summary: inspection.traceSummary,
    detail: inspection,
  });

  const lowConfidenceAction = input.handoffFlow?.confidencePolicy?.lowConfidenceAction;
  const confidence = evaluateExecutionConfidenceUseCase.conduct({
    requestRef: subAgentRun.orchestratorRunId,
    userInstruction: input.userRequest ?? subAgentRun.instruction,
    task: {
      taskClass: inferChatRuntimeTaskClass({ intent: input.intent, agentScope: agent?.scope, contextRefs: input.contextRefs }),
      threshold: input.handoffFlow?.confidencePolicy?.threshold,
      spawnBudgetHint: input.handoffFlow?.confidencePolicy?.spawnBudgetHint,
    },
    workAreaIds: agent?.scope,
    agentCandidates: input.agentCandidates?.length
      ? confidenceAgentCandidates(input.agentCandidates)
      : agent ? [{ id: agent.id, role: agent.scope?.[0], scope: agent.scope }] : undefined,
    runtimeManifest: {
      provider: input.providerId,
      model: input.model,
      workspacePath: input.workspacePath,
      loadedContextCount: manifest.loadedContext?.length ?? 0,
    },
    contextInspectionReport: inspection,
    toolPolicy: input.toolPolicy,
    verificationSignals: input.intent === 'workspace_edit' ? { hasDiff: true, hasReviewCriteria: true } : undefined,
  });
  runs.emitRunTrace(client, {
    runId: subAgentRun.id,
    runKind: 'sub_agent',
    type: 'confidence',
    status: traceStatusForConfidenceDecision(confidence.decision),
    summary: confidence.traceSummary,
    detail: { ...confidence, lowConfidenceAction },
  });

  if (confidence.score < confidence.threshold) {
    runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'handoff',
      status: lowConfidenceAction === 'stop' ? 'failed' : 'running',
      summary: confidenceTransitionSummary({
        score: confidence.score,
        threshold: confidence.threshold,
        decision: confidence.decision,
        action: lowConfidenceAction,
        recommendedAgents: confidence.recommendedAgents,
      }),
      detail: {
        confidenceDecision: confidence.decision,
        lowConfidenceAction,
        recommendedAgents: confidence.recommendedAgents,
        missingContext: confidence.missingContext,
        risks: confidence.risks,
        spawnBudget: confidence.spawnBudget,
      },
    });
  }

  if (input.evaluateSufficiency && inspection.status !== 'sufficient') {
    void input.evaluateSufficiency
      .conduct({
        userRequest: input.userRequest ?? subAgentRun.instruction,
        agentRole: 'sub_agent',
        intent: input.intent,
        loadedContext: manifest.loadedContext ?? [],
        inspection,
      })
      .then(verdict => {
        if (!verdict.reviewed) return;
        runs.emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'context_sufficiency',
          status: verdict.status === 'insufficient' ? 'failed' : 'success',
          summary: verdict.status === 'insufficient'
            ? `컨텍스트 부족 후보 ${verdict.missingContextCandidates.length}개: ${verdict.rationale}`.slice(0, 200)
            : `컨텍스트 충분(LLM 확인): ${verdict.rationale}`.slice(0, 200),
          detail: verdict,
        });
      })
      .catch(() => {});
  }

  runs.updateSubAgentRun(client, subAgentRun, { manifestSnapshotId: manifest.id });
  return manifest;
}

function expectedDryRunEvents(route: DryRunRoute, toolPolicy?: WorkflowAIToolPolicy): string[] {
  const common = [
    'chat_reply_started',
    'orchestrator_run_started',
    'sub_agent_run_started',
    'runtime_manifest_snapshot',
    'run_trace_event:context_inspection',
    'run_trace_event:confidence',
  ];
  if (route === 'status_query') return [...common, 'run_trace_event:model_started', 'chat_reply_delta', 'chat_reply'];
  if (route === 'workspace_edit_plan') {
    if (toolPolicy?.workspaceEdit === 'disabled') {
      return ['chat_reply_started', 'orchestrator_run_started', 'sub_agent_run_started', 'chat_reply_delta', 'chat_reply'];
    }
    return [...common, 'chat_trace_event:workspace_edit_plan', 'approval_requested', 'sub_agent_run_updated:waiting_approval'];
  }
  return [...common, 'chat_trace_event', 'chat_reasoning_delta', 'chat_reply_delta', 'chat_reply'];
}

@Injectable()
export class ChatPromptWorkflowService {
  private readonly chatRequestRefs = new Map<string, ChatRequestRefDto>();
  private readonly chatTaskRefs = new Map<string, ChatTaskRefDto | undefined>();

  constructor(
    private readonly approvals: ApprovalRegistryService,
    private readonly runs: RunRegistryService,
    @Inject(TEAM_MODEL_SETTINGS_READER)
    private readonly teamModelSettingsReader: TeamModelSettingsReader,
    @Inject(MODEL_CLIENT_FACTORY)
    private readonly modelClientFactory: ModelClientFactory,
    @Inject(AGENT_RUNTIME_PROFILE_READER)
    private readonly agentRuntimeProfileReader: AgentRuntimeProfileReader,
    @Inject(CHAT_PROMPT_CLIENT_PUBLISHER)
    private readonly clientPublisher: ChatPromptClientPublisher,
    @Inject(CHAT_CONTEXT_REVIEWER_FACTORY)
    private readonly contextReviewerFactory: ChatContextReviewerFactory,
    @Inject(WORKSPACE_DOCUMENT_READER)
    private readonly documentReader: WorkspaceDocumentReader,
  ) {}

  requestRefById(requestRefId: string): ChatRequestRefDto | undefined {
    return this.chatRequestRefs.get(requestRefId);
  }

  taskRefByRequestId(requestRefId: string): ChatTaskRefDto | undefined {
    return this.chatTaskRefs.get(requestRefId);
  }

  async dryRun(dto: ChatPromptDryRunDto): Promise<ChatPromptDryRunResult> {
    const routedRequest = routeInstructionRequestUseCase.conduct({
      content: dto.content,
      workspacePath: dto.workspacePath,
      requestRefId: runId('req'),
      requestRef: dto.requestRef,
    });
    const { requestRef, route } = routedRequest;
    const contextRefCount = dto.contextRefs?.length ?? 0;
    const attachmentCount = dto.attachments?.length ?? 0;

    try {
      const { modelProviders, modelAuth } = await this.teamModelSettingsReader.read(dto.teamId, dto.userId);
      const { client: aiClient, error } = this.modelClientFactory.create({
        providers: modelProviders,
        auth: modelAuth,
        preferredProviderId: dto.providerId,
        preferredModel: dto.model,
        preferredReasoningEffort: dto.reasoningEffort,
      });
      const aliases = authAliasesForModelProvider(dto.providerId);
      const selectedAuth = modelAuth.find(entry => aliases.includes(entry.providerId))
        ?? modelAuth.find(entry => entry.authenticated);
      const toolPolicy = resolveChatRuntimeToolPolicy(selectedAuth?.toolPolicy, dto.workspacePath);
      const expectedEvents = expectedDryRunEvents(route, toolPolicy);
      const notes = [
        'dry-run은 실제 AI 모델을 호출하지 않습니다.',
        route === 'workspace_edit_plan'
          ? '워크스페이스 작성 요청으로 분류되었습니다. 실제 실행에서는 파일 계획 생성 후 승인 대기로 전환됩니다.'
          : route === 'status_query'
          ? '상태 조회 요청으로 분류되었습니다. 실제 실행에서는 RunStatusSnapshot 기반 응답을 생성합니다.'
          : '일반 모델 응답 경로로 분류되었습니다.',
        contextRefCount > 0 ? `@ 컨텍스트 ${contextRefCount}개가 포함됩니다.` : '',
        attachmentCount > 0 ? `첨부 ${attachmentCount}개가 포함됩니다.` : '',
        toolPolicy.workspaceEdit === 'disabled' ? '현재 권한 정책상 워크스페이스 수정은 비활성화되어 있습니다.' : '',
      ].filter(Boolean);

      if (!aiClient) {
        return { ok: false, mode: 'dry-run', route, requestRef, error: error ?? 'Preset 설정에서 AI 모델을 구성해 주세요.', expectedEvents, notes };
      }

      return {
        ok: true,
        mode: 'dry-run',
        route,
        requestRef,
        requiresApproval: route === 'workspace_edit_plan' && toolPolicy.workspaceEdit !== 'disabled',
        toolPolicy,
        contextRefCount,
        attachmentCount,
        expectedEvents,
        notes,
      };
    } catch (err) {
      return {
        ok: false,
        mode: 'dry-run',
        route,
        requestRef,
        error: friendlyAIErrorMessage(err),
        expectedEvents: expectedDryRunEvents(route),
        notes: ['dry-run 준비 중 설정 조회에 실패했습니다. 실제 모델 호출은 수행하지 않았습니다.'],
      };
    }
  }

  async send(client: Socket, dto: SendChatPromptDto): Promise<void> {
    const workspacePath = resolveChatWorkspacePath({
      explicitWorkspacePath: dto.workspacePath,
      contextRefs: dto.contextRefs,
    });
    const routedRequest = routeInstructionRequestUseCase.conduct({
      content: dto.content,
      workspacePath,
      requestRefId: runId('req'),
      requestRef: dto.requestRef,
    });
    const { requestRef, route } = routedRequest;
    this.chatRequestRefs.set(requestRef.id, requestRef);
    this.chatTaskRefs.set(requestRef.id, dto.taskRef);
    let orchestratorRun: OrchestratorRunDto | undefined;
    let subAgentRun: SubAgentRunDto | undefined;
    try {
      const agentRuntimeProfile = await this.agentRuntimeProfileReader.read(dto.userId);
      const teamSettings = await this.teamModelSettingsReader.read(dto.teamId, dto.userId);
      const { modelProviders, modelAuth } = teamSettings;
      const { client: aiClient, error } = this.modelClientFactory.create({
        providers: modelProviders,
        auth: modelAuth,
        preferredProviderId: dto.providerId,
        preferredModel: dto.model,
        preferredReasoningEffort: dto.reasoningEffort,
      });
      if (!aiClient) {
        this.clientPublisher.replyError(client, {
          message: error ?? 'Preset 설정에서 AI 모델을 구성해 주세요.',
          requestRef,
          taskRef: dto.taskRef,
        });
        return;
      }
      const generateAgentReply = createGenerateAgentReplyUseCase(aiClient);
      const generateStructuredOutput = createGenerateStructuredOutputUseCase(aiClient);
      const persist = sessionPersistenceFor({ workspacePath, teamId: dto.teamId });
      const evaluateSufficiency = createEvaluateContextSufficiencyUseCase(
        this.contextReviewerFactory.create({
          aiClient,
          model: dto.model,
          provider: dto.providerId,
        }),
      );
      const hydratedRefs = await hydrateChatContextRefs({
        refs: dto.contextRefs,
        workspacePath,
        store: persist?.store,
        teamId: dto.teamId,
        documentReader: this.documentReader,
        hotCache: {
          hasOrchestratorRun: runId => this.runs.hasOrchestratorRun(runId),
          hasSubAgentRun: runId => this.runs.hasSubAgentRun(runId),
        },
      });
      const { refs: contextRefs, compactedKinds } = compactChatRuntimeContextRefs(hydratedRefs);
      const promptRunLookup = this.runs.promptRunLookup();
      orchestratorRun = this.runs.createOrchestratorRun(client, { requestRef, content: dto.content, contextRefs }, persist);
      if (compactedKinds.length > 0) {
        this.runs.emitRunTrace(client, {
          runId: orchestratorRun.id,
          runKind: 'orchestrator',
          type: 'context_compaction',
          status: 'success',
          summary: `컨텍스트 예산 초과로 일부만 포함됨: ${compactedKinds.join(', ')}`,
          detail: { compactedKinds },
        });
      }

      const runtimeClaim = selectRuntimeAgentClaim(route, dto.content, teamSettings, agentRuntimeProfile);
      const { primaryFlowId } = runtimeClaim;
      const boundFlowIds = [...runtimeClaim.flowIds];
      const handoffFlow = teamSettings.declarations.find(declaration => declaration.id === primaryFlowId);
      orchestratorRun = this.runs.updateOrchestratorRun(client, orchestratorRun, { boundFlowIds });
      const routeLabel = route === 'workspace_edit_plan'
        ? '워크스페이스 파일 작성'
        : route === 'status_query' ? '작업 상태 보고' : '모델 응답 생성';
      this.runs.appendOrchestratorReasoning(client, orchestratorRun, [
        `요청을 분석했습니다. 처리 경로: ${routeLabel}.`,
        `묶을 협업 흐름: ${boundFlowIds.join(', ')}.`,
        `담당 agent claim: ${runtimeClaim.reason}`,
        summarizeAgentRuntimeProfile(agentRuntimeProfile),
        '동적 sub-agent에게 작업을 위임합니다.',
      ].join('\n'));
      this.runs.emitRunTrace(client, {
        runId: orchestratorRun.id,
        runKind: 'orchestrator',
        type: 'reasoning_delta',
        status: 'running',
        summary: `처리 경로 판단: ${routeLabel} · 협업 흐름 ${boundFlowIds.length}개 적용`,
        detail: { route, boundFlowIds, claimedAgentId: runtimeClaim.agent?.agent.id, claimedWorkAreaIds: runtimeClaim.workAreaIds },
      });

      const aliases = authAliasesForModelProvider(dto.providerId);
      const selectedAuth = modelAuth.find(entry => aliases.includes(entry.providerId))
        ?? modelAuth.find(entry => entry.authenticated);
      const toolPolicy = resolveChatRuntimeToolPolicy(selectedAuth?.toolPolicy, workspacePath);
      const effectiveAttachments = toolPolicy.fileRead === 'disabled' ? [] : dto.attachments;

      this.clientPublisher.replyStarted(client, {
        requestRef,
        taskRef: dto.taskRef,
        startedAt: Date.now(),
      });

      if (route === 'status_query') {
        await this.runStatusQuery({
          client,
          dto,
          requestRef,
          orchestratorRun,
          primaryFlowId,
          contextRefs,
          workspacePath,
          toolPolicy,
          agentRuntimeProfile,
          runtimeClaim,
          teamSettings,
          handoffFlow,
          evaluateSufficiency,
          generateAgentReply,
        });
        return;
      }

      if (route === 'workspace_edit_plan') {
        await this.runWorkspaceEditPlan({
          client,
          dto,
          requestRef,
          orchestratorRun,
          primaryFlowId,
          contextRefs,
          workspacePath,
          toolPolicy,
          agentRuntimeProfile,
          runtimeClaim,
          teamSettings,
          handoffFlow,
          evaluateSufficiency,
          generateStructuredOutput,
          effectiveAttachments,
          promptRunLookup,
        });
        return;
      }

      await this.runModelResponse({
        client,
        dto,
        requestRef,
        orchestratorRun,
        primaryFlowId,
        contextRefs,
        workspacePath,
        toolPolicy,
        agentRuntimeProfile,
        runtimeClaim,
        teamSettings,
        handoffFlow,
        evaluateSufficiency,
        generateAgentReply,
        effectiveAttachments,
        promptRunLookup,
      });
    } catch (err) {
      const message = friendlyAIErrorMessage(err);
      if (subAgentRun) {
        subAgentRun = this.runs.updateSubAgentRun(client, subAgentRun, {
          status: 'failed',
          completedAt: Date.now(),
          output: { kind: 'error', summary: message },
        });
        this.runs.emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'error',
          status: 'failed',
          summary: message,
        });
      }
      if (orchestratorRun) {
        orchestratorRun = this.runs.updateOrchestratorRun(client, orchestratorRun, {
          status: 'failed',
          completedAt: Date.now(),
          finalAnswer: message,
        });
        this.runs.emitRunTrace(client, {
          runId: orchestratorRun.id,
          runKind: 'orchestrator',
          type: 'error',
          status: 'failed',
          summary: message,
        });
      }
      this.clientPublisher.replyError(client, {
        message,
        requestRef,
        taskRef: dto.taskRef,
      });
    }
  }

  private async runStatusQuery(input: {
    client: Socket;
    dto: SendChatPromptDto;
    requestRef: ChatRequestRefDto;
    orchestratorRun: OrchestratorRunDto;
    primaryFlowId: string;
    contextRefs: ChatContextRefDto[];
    workspacePath?: string;
    toolPolicy: WorkflowAIToolPolicy;
    agentRuntimeProfile?: AgentRuntimeUserProfile;
    runtimeClaim: RuntimeAgentClaim;
    teamSettings: TeamModelSettings;
    handoffFlow?: LocalWorkflowDeclarationDto;
    evaluateSufficiency: EvaluateContextSufficiency;
    generateAgentReply: ReturnType<typeof createGenerateAgentReplyUseCase>;
  }): Promise<void> {
    const { client, dto, requestRef, orchestratorRun } = input;
    let subAgentRun = this.runs.createSubAgentRun(client, orchestratorRun, {
      label: '작업 상태 보고',
      purpose: '현재 Orchestrator/Sub-agent run registry를 확인해 사용자에게 설명합니다.',
      instruction: 'RunStatusSnapshot만 근거로 현재 진행 중인 작업, 최근 완료/실패 작업, sub-agent 지시와 trace를 설명하세요.',
      contextRefs: input.contextRefs,
      providerId: dto.providerId,
      model: dto.model,
      flowId: input.primaryFlowId,
    });
    createManifestSnapshot(client, this.runs, subAgentRun, {
      providerId: dto.providerId,
      model: dto.model,
      workspacePath: input.workspacePath,
      toolPolicy: input.toolPolicy,
      agentRuntimeProfile: input.agentRuntimeProfile,
      claimedAgent: input.runtimeClaim.agent,
      agentCandidates: input.teamSettings.entries,
      contextRefs: input.contextRefs,
      handoffFlow: input.handoffFlow,
      intent: intentForRoute('status_query'),
      evaluateSufficiency: input.evaluateSufficiency,
      userRequest: dto.content,
    });
    this.runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: 'Status Reporter LLM이 RunStatusSnapshot을 읽는 중입니다.',
    });
    const chatInput = {
      system: [
        chatSystemPrompt(input.workspacePath),
        '당신은 Collab Orchestrator의 상태 보고 sub-agent입니다.',
        '제공된 snapshot 밖의 작업 상태는 추측하지 마세요.',
      ].join('\n\n'),
      messages: [{
        role: 'user' as const,
        content: statusReportPrompt(this.runs.publicStatusView(this.runs.statusSnapshot(this.approvals.pendingApprovals()))),
      }],
      model: dto.model,
      reasoningEffort: dto.reasoningEffort,
      toolPolicy: input.toolPolicy,
    };
    let reply = '';
    for await (const event of input.generateAgentReply.conduct(chatInput)) {
      if (this.runs.isCancelled(orchestratorRun, subAgentRun)) return;
      if (event.type === 'text_delta') reply += event.text;
      if (event.type === 'completed') {
        reply = event.text;
        continue;
      }
      if (event.type === 'reasoning_summary_delta') {
        subAgentRun = this.runs.appendSubAgentReasoning(client, subAgentRun, event.text);
        this.runs.emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'reasoning_delta',
          status: 'running',
          summary: event.text.slice(0, 240),
        });
      }
      if (event.type !== 'started') this.clientPublisher.streamEvent(client, event, { requestRef, taskRef: dto.taskRef });
    }
    subAgentRun = this.runs.updateSubAgentRun(client, subAgentRun, {
      status: 'completed',
      completedAt: Date.now(),
      output: { kind: 'text', summary: '작업 상태 보고를 완료했습니다.', content: reply },
    });
    this.runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'output_created',
      status: 'success',
      summary: '상태 보고 답변을 생성했습니다.',
    });
    this.runs.maybeEmitConsensusTrace(client, orchestratorRun);
    this.runs.updateOrchestratorRun(client, orchestratorRun, {
      status: 'completed',
      completedAt: Date.now(),
      finalAnswer: reply,
    });
    this.clientPublisher.replyCompleted(client, {
      content: reply,
      requestRef,
      taskRef: dto.taskRef,
      completedAt: Date.now(),
    });
  }

  private async runWorkspaceEditPlan(input: {
    client: Socket;
    dto: SendChatPromptDto;
    requestRef: ChatRequestRefDto;
    orchestratorRun: OrchestratorRunDto;
    primaryFlowId: string;
    contextRefs: ChatContextRefDto[];
    workspacePath?: string;
    toolPolicy: WorkflowAIToolPolicy;
    agentRuntimeProfile?: AgentRuntimeUserProfile;
    runtimeClaim: RuntimeAgentClaim;
    teamSettings: TeamModelSettings;
    handoffFlow?: LocalWorkflowDeclarationDto;
    evaluateSufficiency: EvaluateContextSufficiency;
    generateStructuredOutput: ReturnType<typeof createGenerateStructuredOutputUseCase>;
    effectiveAttachments?: { path: string; name: string; content?: string }[];
    promptRunLookup: ReturnType<RunRegistryService['promptRunLookup']>;
  }): Promise<void> {
    const { client, dto, requestRef, orchestratorRun } = input;
    const workspaceEditRoot = input.workspacePath;
    if (!workspaceEditRoot) return;
    if (input.toolPolicy.workspaceEdit === 'disabled') {
      const reply = [
        '현재 선택한 AI 모델 권한에서 워크스페이스 수정이 비활성화되어 있어 파일을 작성하지 않았습니다.',
        'Preset의 개인 환경 설정에서 워크스페이스 수정을 `제안만` 또는 `허용`으로 바꾸면, 다음 요청부터 파일 작성 계획과 승인 절차를 진행할 수 있습니다.',
      ].join('\n');
      let subAgentRun = this.runs.createSubAgentRun(client, orchestratorRun, {
        label: '워크스페이스 파일 작성 권한 확인',
        purpose: '선택한 모델 권한에 따라 파일 수정 요청을 처리할 수 있는지 확인합니다.',
        instruction: dto.content,
        contextRefs: input.contextRefs,
        providerId: dto.providerId,
        model: dto.model,
        flowId: input.primaryFlowId,
      });
      subAgentRun = this.runs.updateSubAgentRun(client, subAgentRun, {
        status: 'completed',
        completedAt: Date.now(),
        output: { kind: 'text', summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.', content: reply },
      });
      this.runs.updateOrchestratorRun(client, orchestratorRun, {
        status: 'completed',
        completedAt: Date.now(),
        finalAnswer: reply,
      });
      for (const delta of replyChunks(reply)) {
        this.clientPublisher.replyDelta(client, {
          delta,
          requestRef,
          taskRef: dto.taskRef,
        });
      }
      this.clientPublisher.replyCompleted(client, {
        content: reply,
        requestRef,
        taskRef: dto.taskRef,
        completedAt: Date.now(),
      });
      return;
    }
    let subAgentRun = this.runs.createSubAgentRun(client, orchestratorRun, {
      label: input.runtimeClaim.agent?.agent.name ?? '워크스페이스 파일 작성',
      purpose: input.runtimeClaim.agent
        ? `${input.runtimeClaim.agent.agent.name ?? input.runtimeClaim.agent.agent.id}가 요청을 파일 생성/수정 계획으로 변환합니다.`
        : '사용자 요청을 파일 생성/수정 계획으로 변환하고 런타임이 적용할 산출물을 준비합니다.',
      instruction: workspaceEditPrompt({
        content: dto.content,
        workspacePath: workspaceEditRoot,
        history: dto.history,
        contextRefs: input.contextRefs,
        attachments: input.effectiveAttachments,
        lookup: input.promptRunLookup,
      }),
      contextRefs: input.contextRefs,
      providerId: dto.providerId,
      model: dto.model,
      flowId: input.primaryFlowId,
    });
    createManifestSnapshot(client, this.runs, subAgentRun, {
      providerId: dto.providerId,
      model: dto.model,
      workspacePath: workspaceEditRoot,
      toolPolicy: input.toolPolicy,
      agentRuntimeProfile: input.agentRuntimeProfile,
      claimedAgent: input.runtimeClaim.agent,
      agentCandidates: input.teamSettings.entries,
      contextRefs: input.contextRefs,
      handoffFlow: input.handoffFlow,
      intent: intentForRoute('workspace_edit_plan'),
      evaluateSufficiency: input.evaluateSufficiency,
      userRequest: dto.content,
    });
    this.clientPublisher.traceEvent(client, {
      event: { type: 'step', label: '워크스페이스 파일 작성 계획을 생성하는 중', content: workspaceEditRoot },
      requestRef,
      taskRef: dto.taskRef,
    });
    this.runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'file_plan',
      status: 'running',
      summary: '워크스페이스 파일 작성 계획을 생성하는 중입니다.',
    });
    this.clientPublisher.reasoningDelta(client, {
      delta: `요청을 분석해 워크스페이스(${workspaceEditRoot}) 안에 작성할 파일과 내용을 계획합니다.`,
      requestRef,
      taskRef: dto.taskRef,
    });
    subAgentRun = this.runs.appendSubAgentReasoning(client, subAgentRun, `요청을 분석해 워크스페이스(${workspaceEditRoot}) 안에 작성할 파일과 내용을 계획합니다.`);

    const plan = await input.generateStructuredOutput.conduct<WorkspaceEditPlan>({
      system: [
        chatSystemPrompt(workspaceEditRoot),
        input.runtimeClaim.agent?.agent.instructions
          ? `[Claimed Agent Instructions]\n${input.runtimeClaim.agent.agent.instructions}`
          : '',
        'You are a workspace edit planner. Return only JSON matching the schema.',
      ].filter(Boolean).join('\n\n'),
      user: workspaceEditPrompt({
        content: dto.content,
        workspacePath: workspaceEditRoot,
        history: dto.history,
        contextRefs: input.contextRefs,
        attachments: input.effectiveAttachments,
        lookup: input.promptRunLookup,
      }),
      schema: WORKSPACE_EDIT_PLAN_SCHEMA,
      model: dto.model,
      provider: dto.providerId,
    });
    const planReasoning = `\n계획: ${plan.summary}\n대상 파일: ${plan.files.map(f => `${f.action === 'create' ? '신규' : '수정'} ${f.path}`).join(', ')}`;
    this.clientPublisher.reasoningDelta(client, {
      delta: planReasoning,
      requestRef,
      taskRef: dto.taskRef,
    });
    subAgentRun = this.runs.appendSubAgentReasoning(client, subAgentRun, planReasoning);
    this.clientPublisher.traceEvent(client, {
      event: { type: 'workspace_edit_plan', summary: plan.summary, fileCount: plan.files.length },
      requestRef,
      taskRef: dto.taskRef,
    });
    this.runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'file_plan',
      status: 'success',
      summary: `${plan.files.length}개 파일 작성 계획을 생성했습니다.`,
      detail: plan.files.map(file => ({ path: file.path, action: file.action })),
    });

    if (this.runs.isCancelled(orchestratorRun, subAgentRun)) return;
    const approval: ApprovalRequestDto = {
      id: runId('approval'),
      orchestratorRunId: orchestratorRun.id,
      subAgentRunId: subAgentRun.id,
      requestRefId: requestRef.id,
      title: '워크스페이스 파일 작성 승인',
      summary: plan.summary || `${plan.files.length}개 파일을 작성/수정하려고 합니다.`,
      reason: input.toolPolicy.workspaceEdit === 'proposalOnly'
        ? '현재 모델 권한이 제안 모드이므로, 파일 적용 전 사용자 승인이 필요합니다.'
        : '워크스페이스 수정 권한이 허용되어 있지만, 로컬 파일 쓰기 전 사용자 확인을 거칩니다.',
      action: 'workspace_edit',
      status: 'pending',
      requestedAt: Date.now(),
      files: plan.files.map(file => ({
        path: file.path,
        action: file.action,
        patch: synthesizeApprovalPatch(file.path, file.action, file.content ?? ''),
      })),
    };
    subAgentRun = this.runs.updateSubAgentRun(client, subAgentRun, {
      status: 'waiting_approval',
      output: {
        kind: 'structured',
        summary: '워크스페이스 파일 작성 계획을 보존하고 사용자 승인/조정을 기다립니다.',
        data: { policyMode: input.toolPolicy.workspaceEdit, plan, approvalId: approval.id },
      },
    });
    this.approvals.requestWorkspaceApproval({
      approval,
      socketId: client.id,
      workspacePath: workspaceEditRoot,
      plan,
      requestRef,
      taskRef: dto.taskRef,
    });
    this.clientPublisher.approvalRequested(client, approval);
    this.clientPublisher.traceEvent(client, {
      event: { type: 'step', label: '권한 확인 대기', content: `${plan.files.length}개 파일 작성 승인 필요` },
      requestRef,
      taskRef: dto.taskRef,
    });
    this.runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'tool_call',
      status: 'running',
      summary: '워크스페이스 파일 작성 전 사용자 권한 확인을 기다리는 중입니다.',
      detail: approval.files,
    });
  }

  private async runModelResponse(input: {
    client: Socket;
    dto: SendChatPromptDto;
    requestRef: ChatRequestRefDto;
    orchestratorRun: OrchestratorRunDto;
    primaryFlowId: string;
    contextRefs: ChatContextRefDto[];
    workspacePath?: string;
    toolPolicy: WorkflowAIToolPolicy;
    agentRuntimeProfile?: AgentRuntimeUserProfile;
    runtimeClaim: RuntimeAgentClaim;
    teamSettings: TeamModelSettings;
    handoffFlow?: LocalWorkflowDeclarationDto;
    evaluateSufficiency: EvaluateContextSufficiency;
    generateAgentReply: ReturnType<typeof createGenerateAgentReplyUseCase>;
    effectiveAttachments?: { path: string; name: string; content?: string }[];
    promptRunLookup: ReturnType<RunRegistryService['promptRunLookup']>;
  }): Promise<void> {
    const { client, dto, requestRef, orchestratorRun } = input;
    let subAgentRun = this.runs.createSubAgentRun(client, orchestratorRun, {
      label: input.runtimeClaim.agent?.agent.name ?? '모델 응답 생성',
      purpose: input.runtimeClaim.agent
        ? `${input.runtimeClaim.agent.agent.name ?? input.runtimeClaim.agent.agent.id}가 ${input.runtimeClaim.workAreaIds.join(', ') || '일반'} 범주의 요청을 처리합니다.`
        : '사용자 요청과 명시 컨텍스트를 바탕으로 답변을 생성합니다.',
      instruction: [
        input.runtimeClaim.agent?.agent.instructions
          ? `[Agent Instructions]\n${input.runtimeClaim.agent.agent.instructions}`
          : '',
        withContextRefs(dto.content, input.contextRefs, input.promptRunLookup),
      ].filter(Boolean).join('\n\n'),
      contextRefs: input.contextRefs,
      providerId: dto.providerId,
      model: dto.model,
      flowId: input.primaryFlowId,
    });
    createManifestSnapshot(client, this.runs, subAgentRun, {
      providerId: dto.providerId,
      model: dto.model,
      workspacePath: input.workspacePath,
      toolPolicy: input.toolPolicy,
      agentRuntimeProfile: input.agentRuntimeProfile,
      claimedAgent: input.runtimeClaim.agent,
      agentCandidates: input.teamSettings.entries,
      contextRefs: input.contextRefs,
      handoffFlow: input.handoffFlow,
      intent: intentForRoute('model_response'),
      evaluateSufficiency: input.evaluateSufficiency,
      userRequest: dto.content,
    });
    this.runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: `${dto.providerId ?? 'selected provider'} 모델 응답 생성을 시작했습니다.`,
    });
    const chatInput = {
      system: [
        chatSystemPrompt(input.workspacePath),
        input.runtimeClaim.agent?.agent.instructions
          ? `[Claimed Agent Instructions]\n${input.runtimeClaim.agent.agent.instructions}`
          : '',
      ].filter(Boolean).join('\n\n'),
      messages: [...dto.history, { role: 'user' as const, content: withContextRefs(dto.content, input.contextRefs, input.promptRunLookup) }],
      model: dto.model,
      reasoningEffort: dto.reasoningEffort,
      attachments: input.effectiveAttachments,
      toolPolicy: input.toolPolicy,
    };

    let reply = '';
    for await (const event of input.generateAgentReply.conduct(chatInput)) {
      if (this.runs.isCancelled(orchestratorRun, subAgentRun)) return;
      if (event.type === 'text_delta') reply += event.text;
      if (event.type === 'completed') {
        reply = event.text;
        continue;
      }
      if (event.type === 'reasoning_summary_delta') {
        subAgentRun = this.runs.appendSubAgentReasoning(client, subAgentRun, event.text);
        this.runs.emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: 'reasoning_delta',
          status: 'running',
          summary: event.text.slice(0, 240),
        });
      }
      if (event.type === 'trace_event') {
        this.runs.emitRunTrace(client, {
          runId: subAgentRun.id,
          runKind: 'sub_agent',
          type: event.event.type === 'web' ? 'web_fetch'
            : event.event.type === 'tool' ? 'tool_call'
            : event.event.type === 'file' ? 'file_edit'
            : 'model_started',
          status: 'running',
          summary: JSON.stringify(event.event).slice(0, 240),
          detail: event.event,
        });
      }
      if (event.type !== 'started') this.clientPublisher.streamEvent(client, event, { requestRef, taskRef: dto.taskRef });
    }
    subAgentRun = this.runs.updateSubAgentRun(client, subAgentRun, {
      status: 'completed',
      completedAt: Date.now(),
      output: { kind: 'text', summary: '모델 응답 생성을 완료했습니다.', content: reply },
    });
    this.runs.emitRunTrace(client, {
      runId: subAgentRun.id,
      runKind: 'sub_agent',
      type: 'output_created',
      status: 'success',
      summary: '모델 응답을 생성했습니다.',
    });
    this.runs.maybeEmitConsensusTrace(client, orchestratorRun);
    this.runs.updateOrchestratorRun(client, orchestratorRun, {
      status: 'completed',
      completedAt: Date.now(),
      finalAnswer: reply,
    });
    this.clientPublisher.replyCompleted(client, {
      content: reply,
      requestRef,
      taskRef: dto.taskRef,
      completedAt: Date.now(),
    });
  }
}
