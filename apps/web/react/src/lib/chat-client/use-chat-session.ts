import { useEffect, useRef, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority.js';
import { createChatServiceClient } from './chat-service-client';
import type {
  ChatAttachmentDto,
  ChatConnectionStatus,
  ChatContextRefDto,
  ChatHistoryMessageDto,
  ChatMessage,
  ChatOutboundEvent,
  ApprovalRequestDto,
  CoordinationRequestDto,
  ChatReasoningEffort,
  ChatPromptExecutionShapeDto,
  ContextRequiredDispositionDto,
  ContextRequiredRequestDto,
  ChatRequestRefDto,
  ChatTaskRefDto,
  ChatRenderableComponentDescriptorDto,
  NegotiationSessionDto,
  OrchestratorRunDto,
  RunTraceEventDto,
  RuntimeManifestSnapshotDto,
  SessionSearchHitDto,
  SubAgentRunDto,
  StepContextDto,
} from './chat-session-contract';
import { useChatRuntimeStore } from './chat-runtime-store';
import type { WorkflowModification } from '@/application/workflows/workflow-modification';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { patchWorkspaceMissionGoal } from '@/stores/project-workspace-updates';
import { projectMissionGoalRunResult } from '@/application/workflows/mission-goal-runtime-artifact';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function friendlyChatError(message: string): string {
  if (/resource\.not-found/i.test(message)) {
    return '요청한 팀·미션 실행 리소스를 찾을 수 없거나 현재 세션에서 접근할 수 없습니다. 선택된 팀과 미션을 다시 확인한 뒤 요청해 주세요.';
  }
  if (/timed out|timeout/i.test(message)) {
    return '요청 처리 시간이 초과되었습니다. 모델 CLI가 응답을 완료하지 못했어요. 같은 요청을 다시 보내거나 모델 실행 상태를 확인해 주세요.';
  }
  return `요청 처리 중 문제가 발생했습니다.\n${message}`;
}

function applyMissionGoalRunResult(run: SubAgentRunDto): void {
  const result = projectMissionGoalRunResult(run);
  if (!result) return;
  const state = useProjectWorkspaceStore.getState();
  const mission = result.missionId
    ? state.missionsById[result.missionId]
    : Object.values(state.missionsById).find(candidate =>
        candidate.goals.some(goal => goal.id === result.goalId),
      );
  const goal = mission?.goals.find(candidate => candidate.id === result.goalId);
  if (!mission || !goal) return;
  const artifactsById = new Map((goal.artifacts ?? []).map(artifact => [artifact.id, artifact]));
  for (const artifact of result.artifacts) artifactsById.set(artifact.id, artifact);
  patchWorkspaceMissionGoal(mission.id, goal.id, {
    status: 'fulfilled',
    progress: 100,
    artifacts: [...artifactsById.values()],
  });
}

export interface ChatSessionState {
  status: ChatConnectionStatus;
  statusError: string | undefined;
  messages: ChatMessage[];
  currentExecutionId: string | undefined;
  isAwaitingReply: boolean;
  pendingRequests: Record<string, ChatRequestRefDto>;
  orchestratorRuns: Record<string, OrchestratorRunDto>;
  subAgentRuns: Record<string, SubAgentRunDto>;
  runTraceEvents: Record<string, RunTraceEventDto[]>;
  manifestSnapshots: Record<string, RuntimeManifestSnapshotDto>;
  approvalRequests: Record<string, ApprovalRequestDto>;
  coordinationRequests: Record<string, CoordinationRequestDto>;
  negotiationSessions: Record<string, NegotiationSessionDto>;
  contextRequests: Record<string, ContextRequiredRequestDto>;
  renderableComponents: Record<string, ChatRenderableComponentDescriptorDto>;
  sessionSearchHits: SessionSearchHitDto[];
}

export interface ChatSessionActions {
  sendInstruction(content: string): void;
  haltExecution(): void;
  sendParseModification(text: string, stepContext: StepContextDto[]): void;
  sendChatPrompt(
    content: string,
    history: ChatHistoryMessageDto[],
    options?: ChatPromptOptions,
  ): void;
  resolveApproval(approvalId: string, approved: boolean): void;
  resolveNegotiation(sessionId: string, approved: boolean): void;
  resolveCoordination(
    coordinationId: string,
    approved: boolean,
    action?: CoordinationRequestDto['recommendedAction'],
  ): void;
  submitCoordinationResponse(coordinationId: string, response: unknown): void;
  submitContextResponse(
    contextRequestId: string,
    requestRefId: string,
    disposition: ContextRequiredDispositionDto,
    content?: string,
  ): void;
  cancelRun(runId: string): void;
  settleRoutingRecommendation(id: string, status: 'accepted' | 'dismissed'): void;
  searchSession(query: string, workspacePath?: string): void;
}

export interface ChatPromptOptions {
  providerId?: string;
  model?: string;
  reasoningEffort?: ChatReasoningEffort;
  attachments?: ChatAttachmentDto[];
  contextRefs?: ChatContextRefDto[];
  workspacePath?: string;
  executionShape?: ChatPromptExecutionShapeDto;
  requestRef?: ChatRequestRefDto;
  taskRef?: ChatTaskRefDto;
}

export interface ChatSessionCallbacks {
  onWorkflowModificationProposed?: (modification: WorkflowModification | null) => void;
  requestRunStatusOnConnect?: boolean;
}

export function useChatSession(
  channelId: string | undefined,
  wsUrl: string = '/chat',
  callbacks: ChatSessionCallbacks = {},
): ChatSessionState & ChatSessionActions {
  const queryClient = useQueryClient();
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);

  const clientRef = useRef(createChatServiceClient(wsUrl));
  const [status, setStatus] = useState<ChatConnectionStatus>('idle');
  const [statusError, setStatusError] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentExecutionId, setCurrentExecutionId] = useState<string | undefined>();
  const [pendingRequests, setPendingRequests] = useState<Record<string, ChatRequestRefDto>>({});
  const [orchestratorRuns, setOrchestratorRuns] = useState<Record<string, OrchestratorRunDto>>({});
  const [subAgentRuns, setSubAgentRuns] = useState<Record<string, SubAgentRunDto>>({});
  const [runTraceEvents, setRunTraceEvents] = useState<Record<string, RunTraceEventDto[]>>({});
  const [manifestSnapshots, setManifestSnapshots] = useState<
    Record<string, RuntimeManifestSnapshotDto>
  >({});
  const [approvalRequests, setApprovalRequests] = useState<Record<string, ApprovalRequestDto>>({});
  const [coordinationRequests, setCoordinationRequests] = useState<
    Record<string, CoordinationRequestDto>
  >({});
  const [negotiationSessions, setNegotiationSessions] = useState<
    Record<string, NegotiationSessionDto>
  >({});
  const [contextRequests, setContextRequests] = useState<Record<string, ContextRequiredRequestDto>>(
    {},
  );
  const [renderableComponents, setRenderableComponents] = useState<
    Record<string, ChatRenderableComponentDescriptorDto>
  >({});
  const [sessionSearchHits, setSessionSearchHits] = useState<SessionSearchHitDto[]>([]);
  const pendingRequestsRef = useRef<Record<string, ChatRequestRefDto>>({});
  const latestSearchQueryId = useRef<string>('');
  const replyTimeoutRefs = useRef<Record<string, number>>({});

  // Keep callbacks stable — updated on each render without triggering reconnect
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  // Event handler — accumulates text_delta into assistant message
  const pendingDeltaRef = useRef<{ id: string; agentId: string; content: string } | null>(null);

  const clearReplyTimeout = useCallback((requestId?: string) => {
    if (requestId) {
      const timeout = replyTimeoutRefs.current[requestId];
      if (timeout !== undefined) window.clearTimeout(timeout);
      delete replyTimeoutRefs.current[requestId];
      return;
    }
    for (const timeout of Object.values(replyTimeoutRefs.current)) window.clearTimeout(timeout);
    replyTimeoutRefs.current = {};
  }, []);

  const settleRequest = useCallback(
    (requestRef?: ChatRequestRefDto) => {
      if (!requestRef) return;
      clearReplyTimeout(requestRef.id);
      setPendingRequests(prev => {
        const next = { ...prev };
        delete next[requestRef.id];
        return next;
      });
    },
    [clearReplyTimeout],
  );

  const handleEvent = useCallback(
    (event: ChatOutboundEvent) => {
      const ensureAssistantStream = (
        requestRef: ChatRequestRefDto | undefined,
        taskRef: ChatTaskRefDto | undefined,
        startedAt?: number,
      ) => {
        if (!requestRef) return;
        setMessages(prev => {
          const streamId = `stream-${requestRef.id}`;
          if (prev.some(message => message.id === streamId)) return prev;
          return [
            ...prev,
            {
              id: streamId,
              role: 'assistant',
              content: '',
              requestRef,
              taskRef,
              streamState: 'running',
              startedAt: startedAt ?? Date.now(),
              traceEvents: [],
              timestamp: Date.now(),
            },
          ];
        });
      };

      switch (event.kind) {
        case 'instruction_accepted':
          setCurrentExecutionId(event.executionId);
          break;

        case 'agent_started':
          pendingDeltaRef.current = {
            id: generateId(),
            agentId: event.agentId,
            content: '',
          };
          break;

        case 'text_delta': {
          const pending = pendingDeltaRef.current;
          if (pending && pending.agentId === event.agentId) {
            pending.content += event.delta;
          }
          break;
        }

        case 'workflow_completed': {
          const pending = pendingDeltaRef.current;
          const finalContent = pending?.content ?? event.finalOutput;
          const agentId = pending?.agentId;
          pendingDeltaRef.current = null;

          setMessages(prev => [
            ...prev,
            {
              id: generateId(),
              role: 'assistant',
              content: finalContent,
              agentId,
              timestamp: Date.now(),
            },
          ]);

          // Invalidate execution query so Workflow + Output panels refresh
          if (selectedMissionId) {
            void queryClient.invalidateQueries({
              queryKey: ['workspace-execution', activeTeamId, activeProjectId, selectedMissionId],
            });
          }
          break;
        }

        case 'workflow_modification_proposed':
          callbacksRef.current.onWorkflowModificationProposed?.(event.modification);
          break;

        case 'orchestrator_run_started': {
          const requestRef = pendingRequestsRef.current[event.run.requestRefId] ?? {
            id: event.run.requestRefId,
            label: '요청',
            excerpt: event.run.userInstruction.replace(/\s+/g, ' ').trim().slice(0, 96),
          };
          setMessages(prev => {
            const existingIndex = prev.findIndex(
              message => message.role === 'user' && message.requestRef?.id === requestRef.id,
            );
            if (existingIndex >= 0) {
              if (prev[existingIndex]?.contextRefs?.length || event.run.contextRefs.length === 0) {
                return prev;
              }
              return prev.map((message, index) =>
                index === existingIndex
                  ? { ...message, contextRefs: event.run.contextRefs }
                  : message,
              );
            }
            return [
              ...prev,
              {
                id: `request-${requestRef.id}`,
                role: 'user',
                content: event.run.userInstruction,
                contextRefs: event.run.contextRefs,
                requestRef,
                taskRef: event.run.taskRef,
                timestamp: event.run.createdAt,
              },
            ];
          });
          ensureAssistantStream(
            requestRef,
            event.run.taskRef,
            event.run.startedAt ?? event.run.createdAt,
          );
          setOrchestratorRuns(prev => ({ ...prev, [event.run.id]: event.run }));
          useChatRuntimeStore.getState().upsertOrchestratorRun(event.run);
          break;
        }
        case 'orchestrator_run_updated':
          setOrchestratorRuns(prev => ({ ...prev, [event.run.id]: event.run }));
          useChatRuntimeStore.getState().upsertOrchestratorRun(event.run);
          break;

        case 'sub_agent_run_started':
        case 'sub_agent_run_updated': {
          setSubAgentRuns(prev => ({ ...prev, [event.run.id]: event.run }));
          useChatRuntimeStore.getState().upsertSubAgentRun(event.run);
          applyMissionGoalRunResult(event.run);
          break;
        }

        case 'run_trace_event':
          setRunTraceEvents(prev => ({
            ...prev,
            [event.event.runId]: [...(prev[event.event.runId] ?? []), event.event],
          }));
          useChatRuntimeStore.getState().appendRunTrace(event.event);
          break;

        case 'run_status_snapshot': {
          const snap = event.snapshot;
          const orchestrators = [
            ...snap.activeOrchestratorRuns,
            ...snap.recentCompletedOrchestratorRuns,
          ];
          const subAgents = [...snap.activeSubAgentRuns, ...snap.recentCompletedSubAgentRuns];
          for (const run of subAgents) applyMissionGoalRunResult(run);
          setOrchestratorRuns(prev => {
            const next = { ...prev };
            for (const run of orchestrators) next[run.id] = run;
            return next;
          });
          setSubAgentRuns(prev => {
            const next = { ...prev };
            for (const run of subAgents) next[run.id] = run;
            return next;
          });
          setRunTraceEvents(prev => ({ ...prev, ...snap.tracesByRunId }));
          setManifestSnapshots(prev => ({ ...prev, ...snap.manifestsById }));
          setNegotiationSessions(prev => {
            const next = { ...prev };
            for (const session of snap.activeNegotiationSessions ?? []) next[session.id] = session;
            for (const session of snap.recentResolvedNegotiationSessions ?? [])
              next[session.id] = session;
            return next;
          });
          setCoordinationRequests(prev => {
            const next = { ...prev };
            for (const coordination of snap.activeCoordinations ?? [])
              next[coordination.id] = coordination;
            for (const coordination of snap.recentResolvedCoordinations ?? [])
              next[coordination.id] = coordination;
            return next;
          });
          if (snap.quality) useChatRuntimeStore.getState().upsertQualitySnapshot(snap.quality);
          useChatRuntimeStore.getState().hydrateFromSnapshot(snap);
          break;
        }

        case 'chat_component_ready':
        case 'chat_component_updated':
          setRenderableComponents(prev => ({ ...prev, [event.component.id]: event.component }));
          break;

        case 'chat_component_removed':
          setRenderableComponents(prev => {
            const next = { ...prev };
            delete next[event.component.id];
            return next;
          });
          break;

        case 'runtime_manifest_snapshot':
          setManifestSnapshots(prev => ({ ...prev, [event.manifest.id]: event.manifest }));
          useChatRuntimeStore.getState().upsertManifestSnapshot(event.manifest);
          break;

        case 'session_search_results':
          // 최신 query의 결과만 반영(stale 응답 무시).
          if (event.queryId === latestSearchQueryId.current) setSessionSearchHits(event.hits);
          break;

        case 'approval_requested':
        case 'approval_updated':
          setApprovalRequests(prev => ({ ...prev, [event.approval.id]: event.approval }));
          useChatRuntimeStore.getState().upsertApprovalRequest(event.approval);
          if (event.kind === 'approval_requested') clearReplyTimeout(event.approval.requestRefId);
          break;

        case 'coordination_requested':
        case 'coordination_updated':
        case 'coordination_resolved':
          setCoordinationRequests(prev => ({
            ...prev,
            [event.coordination.id]: event.coordination,
          }));
          useChatRuntimeStore.getState().upsertCoordinationRequest(event.coordination);
          if (event.kind === 'coordination_requested')
            clearReplyTimeout(event.coordination.requestRefId);
          break;

        case 'negotiation_session_started':
        case 'negotiation_session_updated':
          setNegotiationSessions(prev => ({ ...prev, [event.session.id]: event.session }));
          useChatRuntimeStore.getState().upsertNegotiationSession(event.session);
          break;

        case 'context_required':
          setContextRequests(prev => ({ ...prev, [event.request.id]: event.request }));
          clearReplyTimeout(event.request.requestRef.id);
          break;

        case 'chat_reply':
          settleRequest(event.requestRef);
          setMessages(prev => {
            const streamId = `stream-${event.requestRef?.id}`;
            let found = false;
            const next = prev.map(message => {
              if (message.id !== streamId) return message;
              found = true;
              return {
                ...message,
                content: event.content,
                requestRef: event.requestRef,
                taskRef: event.taskRef,
                streamState: 'completed' as const,
                completedAt: event.completedAt ?? Date.now(),
              };
            });
            if (found) return next;
            return [
              ...prev,
              {
                id: generateId(),
                role: 'assistant',
                content: event.content,
                requestRef: event.requestRef,
                taskRef: event.taskRef,
                streamState: 'completed',
                completedAt: event.completedAt ?? Date.now(),
                timestamp: Date.now(),
              },
            ];
          });
          break;

        case 'chat_reply_started': {
          if (!event.requestRef) break;
          ensureAssistantStream(event.requestRef, event.taskRef, event.startedAt);
          break;
        }

        case 'chat_reply_delta': {
          if (!event.requestRef) break;
          const streamId = `stream-${event.requestRef.id}`;
          setMessages(prev =>
            prev.map(message =>
              message.id === streamId
                ? {
                    ...message,
                    content: `${message.content}${event.delta}`,
                    requestRef: event.requestRef,
                    taskRef: event.taskRef,
                    streamState: 'running',
                  }
                : message,
            ),
          );
          break;
        }

        case 'chat_reasoning_delta': {
          if (!event.requestRef) break;
          if (event.source !== 'model' || event.format !== 'summary_delta') break;
          const streamId = `stream-${event.requestRef.id}`;
          setMessages(prev =>
            prev.map(message =>
              message.id === streamId
                ? {
                    ...message,
                    reasoningSummary: `${message.reasoningSummary ?? ''}${event.delta}`,
                    requestRef: event.requestRef,
                    taskRef: event.taskRef,
                    streamState: 'running',
                  }
                : message,
            ),
          );
          break;
        }

        case 'chat_trace_event': {
          if (!event.requestRef) break;
          const streamId = `stream-${event.requestRef.id}`;
          setMessages(prev =>
            prev.map(message =>
              message.id === streamId
                ? {
                    ...message,
                    traceEvents: [...(message.traceEvents ?? []), event.event],
                    requestRef: event.requestRef,
                    taskRef: event.taskRef,
                    streamState: 'running',
                  }
                : message,
            ),
          );
          break;
        }

        case 'chat_reply_error':
          settleRequest(event.requestRef);
          setMessages(prev => {
            const streamId = `stream-${event.requestRef?.id}`;
            let found = false;
            const next = prev.map(message => {
              if (message.id !== streamId) return message;
              found = true;
              return {
                ...message,
                content: friendlyChatError(event.message),
                requestRef: event.requestRef,
                taskRef: event.taskRef,
                streamState: 'failed' as const,
                completedAt: Date.now(),
                timestamp: Date.now(),
              };
            });
            if (found) return next;
            return [
              ...prev,
              {
                id: generateId(),
                role: 'assistant',
                content: friendlyChatError(event.message),
                requestRef: event.requestRef,
                taskRef: event.taskRef,
                streamState: 'failed',
                completedAt: Date.now(),
                timestamp: Date.now(),
              },
            ];
          });
          break;

        case 'error':
          clearReplyTimeout();
          setPendingRequests({});
          setMessages(prev => [
            ...prev,
            {
              id: generateId(),
              role: 'assistant',
              content: friendlyChatError(event.message),
              timestamp: Date.now(),
            },
          ]);
          break;
      }
    },
    [
      queryClient,
      activeTeamId,
      activeProjectId,
      selectedMissionId,
      clearReplyTimeout,
      settleRequest,
    ],
  );

  useEffect(() => {
    pendingRequestsRef.current = pendingRequests;
  }, [pendingRequests]);

  // Connect when channelId is available
  useEffect(() => {
    const client = clientRef.current;

    const unsubEvent = client.onEvent(handleEvent);
    const unsubStatus = client.onStatusChange((s, err) => {
      setStatus(s);
      setStatusError(err);
      // 필요한 화면에서만 run registry 스냅샷을 요청해 동적 워크플로를 복원한다.
      if (s === 'connected' && callbacksRef.current.requestRunStatusOnConnect === true) {
        client.send({ kind: 'request_run_status' });
      }
    });

    if (channelId && currentUserId && authority.canWrite) {
      client.connect(channelId, currentUserId);
    }

    return () => {
      unsubEvent();
      unsubStatus();
      clearReplyTimeout();
      client.disconnect();
    };
  }, [authority.canWrite, channelId, currentUserId, handleEvent, clearReplyTimeout]);

  const sendInstruction = useCallback(
    (content: string) => {
      if (!authority.canWrite || !channelId || !currentUserId || !currentExecutionId) return;

      setMessages(prev => [
        ...prev,
        { id: generateId(), role: 'user', content, timestamp: Date.now() },
      ]);

      clientRef.current.send({
        kind: 'send_instruction',
        channelId,
        content,
        authorId: currentUserId,
        exchangeId: generateId(),
        executionId: currentExecutionId,
      });
    },
    [authority.canWrite, channelId, currentUserId, currentExecutionId],
  );

  const haltExecution = useCallback(() => {
    if (!authority.canWrite || !channelId || !currentExecutionId) return;
    clientRef.current.send({
      kind: 'halt_execution',
      channelId,
      executionId: currentExecutionId,
    });
  }, [authority.canWrite, channelId, currentExecutionId]);

  const sendParseModification = useCallback(
    (text: string, stepContext: StepContextDto[]) => {
      if (!authority.canWrite || !activeTeamId || !currentUserId) return;
      clientRef.current.send({
        kind: 'parse_workflow_modification',
        teamId: activeTeamId,
        userId: currentUserId,
        text,
        stepContext,
      });
    },
    [activeTeamId, authority.canWrite, currentUserId],
  );

  const sendChatPrompt = useCallback(
    (content: string, history: ChatHistoryMessageDto[], options?: ChatPromptOptions) => {
      if (!authority.canWrite || !activeTeamId || !currentUserId) return;
      const requestRef = options?.requestRef ?? {
        id: generateId(),
        label: '요청',
        excerpt: content.replace(/\s+/g, ' ').trim().slice(0, 48),
      };
      setMessages(prev => {
        if (
          prev.some(message => message.role === 'user' && message.requestRef?.id === requestRef.id)
        )
          return prev;
        return [
          ...prev,
          {
            id: `request-${requestRef.id}`,
            role: 'user',
            content,
            contextRefs: options?.contextRefs,
            requestRef,
            taskRef: options?.taskRef,
            timestamp: Date.now(),
          },
        ];
      });
      setPendingRequests(prev => ({ ...prev, [requestRef.id]: requestRef }));
      replyTimeoutRefs.current[requestRef.id] = window.setTimeout(() => {
        settleRequest(requestRef);
        setMessages(prev => [
          ...prev,
          {
            id: generateId(),
            role: 'assistant',
            content:
              '요청 처리 시간이 초과되었습니다 (10분). 모델이 응답을 완료하지 못했어요. 같은 요청을 다시 보내거나 모델 CLI 실행 상태를 확인해 주세요.',
            requestRef,
            taskRef: options?.taskRef,
            timestamp: Date.now(),
          },
        ]);
      }, 600_000); // 10분
      clientRef.current.send({
        kind: 'send_chat_prompt',
        teamId: activeTeamId,
        userId: currentUserId,
        content,
        history,
        providerId: options?.providerId,
        model: options?.model,
        reasoningEffort: options?.reasoningEffort,
        attachments: options?.attachments,
        contextRefs: options?.contextRefs,
        workspacePath: options?.workspacePath,
        executionShape: options?.executionShape,
        requestRef,
        taskRef: options?.taskRef,
      });
    },
    [activeTeamId, authority.canWrite, currentUserId, settleRequest],
  );

  const searchSession = useCallback((query: string, workspacePath?: string) => {
    const queryId = generateId();
    latestSearchQueryId.current = queryId;
    if (!query.trim()) {
      setSessionSearchHits([]);
      return;
    }
    clientRef.current.send({ kind: 'search_session', queryId, query, workspacePath });
  }, []);

  const resolveApproval = useCallback(
    (approvalId: string, approved: boolean) => {
      if (!authority.canWrite) return;
      clientRef.current.send({
        kind: 'resolve_approval',
        approvalId,
        approved,
      });
    },
    [authority.canWrite],
  );

  const resolveNegotiation = useCallback(
    (sessionId: string, approved: boolean) => {
      if (!authority.canWrite) return;
      clientRef.current.send({
        kind: 'resolve_negotiation',
        sessionId,
        approved,
      });
    },
    [authority.canWrite],
  );

  const resolveCoordination = useCallback(
    (
      coordinationId: string,
      approved: boolean,
      action?: CoordinationRequestDto['recommendedAction'],
    ) => {
      if (!authority.canWrite) return;
      clientRef.current.send({
        kind: 'resolve_coordination',
        coordinationId,
        approved,
        action,
      });
    },
    [authority.canWrite],
  );

  const submitCoordinationResponse = useCallback(
    (coordinationId: string, response: unknown) => {
      if (!authority.canWrite || !currentUserId) return;
      clientRef.current.send({
        kind: 'submit_coordination_response',
        sessionId: coordinationId,
        responderId: currentUserId,
        response,
      });
    },
    [authority.canWrite, currentUserId],
  );

  const submitContextResponse = useCallback(
    (
      contextRequestId: string,
      requestRefId: string,
      disposition: ContextRequiredDispositionDto,
      content?: string,
    ) => {
      if (!authority.canWrite) return;
      clientRef.current.send({
        kind: 'submit_context_response',
        contextRequestId,
        requestRefId,
        disposition,
        content,
      });
      setContextRequests(prev => {
        const next = { ...prev };
        delete next[contextRequestId];
        return next;
      });
    },
    [authority.canWrite],
  );

  const cancelRun = useCallback(
    (runId: string) => {
      if (!authority.canWrite) return;
      clientRef.current.send({
        kind: 'cancel_run',
        runId,
      });
    },
    [authority.canWrite],
  );

  const settleRoutingRecommendation = useCallback(
    (id: string, status: 'accepted' | 'dismissed') => {
      if (!authority.canWrite) return;
      clientRef.current.send({
        kind: 'settle_routing_recommendation',
        id,
        status,
      });
    },
    [authority.canWrite],
  );

  useEffect(() => {
    useChatRuntimeStore.getState().setRuntimeActions({
      resolveApproval,
      resolveNegotiation,
      resolveCoordination,
      submitCoordinationResponse,
      cancelRun,
      settleRoutingRecommendation,
    });
    return () => {
      useChatRuntimeStore.getState().setRuntimeActions({
        resolveApproval: undefined,
        resolveNegotiation: undefined,
        resolveCoordination: undefined,
        submitCoordinationResponse: undefined,
        cancelRun: undefined,
        settleRoutingRecommendation: undefined,
      });
    };
  }, [
    resolveApproval,
    resolveNegotiation,
    resolveCoordination,
    submitCoordinationResponse,
    cancelRun,
    settleRoutingRecommendation,
  ]);

  return {
    status,
    statusError,
    messages,
    currentExecutionId,
    isAwaitingReply: Object.keys(pendingRequests).length > 0,
    pendingRequests,
    orchestratorRuns,
    subAgentRuns,
    runTraceEvents,
    manifestSnapshots,
    approvalRequests,
    coordinationRequests,
    negotiationSessions,
    contextRequests,
    renderableComponents,
    sessionSearchHits,
    sendInstruction,
    haltExecution,
    sendParseModification,
    sendChatPrompt,
    resolveApproval,
    resolveNegotiation,
    resolveCoordination,
    submitCoordinationResponse,
    submitContextResponse,
    cancelRun,
    settleRoutingRecommendation,
    searchSession,
  };
}
