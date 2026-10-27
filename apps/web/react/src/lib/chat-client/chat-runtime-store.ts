import { create } from 'zustand';
import type {
  ApprovalRequestDto,
  CoordinationRequestDto,
  NegotiationSessionDto,
  OrchestratorRunDto,
  RunStatusDto,
  RunStatusSnapshotDto,
  RunTraceEventDto,
  RuntimeManifestSnapshotDto,
  SubAgentRunDto,
} from './chat-session-contract';

// 완료/실패/중단된 sub-agent를 즉시 제거하지 않고 잠시 노출했다가 사라지게 하는
// 유예 시간(ms). 사용자가 "이 작업이 끝났다"는 전환을 인지할 수 있도록 한다.
const FADE_GRACE_MS = 2_600;

function isTerminalStatus(status: RunStatusDto): boolean {
  return status === 'completed' || status === 'failed' || status === 'cancelled';
}

function isActiveStatus(status: RunStatusDto): boolean {
  return status === 'queued'
    || status === 'running'
    || status === 'waiting_context'
    || status === 'waiting_approval';
}

interface ChatRuntimeState {
  orchestratorRuns: Record<string, OrchestratorRunDto>;
  subAgentRuns: Record<string, SubAgentRunDto>;
  runTraceEvents: Record<string, RunTraceEventDto[]>;
  manifestSnapshots: Record<string, RuntimeManifestSnapshotDto>;
  approvalRequests: Record<string, ApprovalRequestDto>;
  coordinationRequests: Record<string, CoordinationRequestDto>;
  negotiationSessions: Record<string, NegotiationSessionDto>;
  qualitySnapshot?: RunStatusSnapshotDto['quality'];
  // 완료 직후 fade-out으로 잠시 노출되는 run id → 완료 시각
  fadingRunIds: Record<string, number>;
  resolveApproval?: (approvalId: string, approved: boolean) => void;
  cancelRun?: (runId: string) => void;
  settleRoutingRecommendation?: (id: string, status: 'accepted' | 'dismissed') => void;
  resolveNegotiation?: (sessionId: string, approved: boolean) => void;
  resolveCoordination?: (
    coordinationId: string,
    approved: boolean,
    action?: CoordinationRequestDto['recommendedAction'],
  ) => void;
  submitCoordinationResponse?: (coordinationId: string, response: unknown) => void;

  upsertOrchestratorRun(run: OrchestratorRunDto): void;
  upsertSubAgentRun(run: SubAgentRunDto): void;
  appendRunTrace(event: RunTraceEventDto): void;
  upsertManifestSnapshot(manifest: RuntimeManifestSnapshotDto): void;
  upsertApprovalRequest(approval: ApprovalRequestDto): void;
  upsertCoordinationRequest(coordination: CoordinationRequestDto): void;
  upsertNegotiationSession(session: NegotiationSessionDto): void;
  upsertQualitySnapshot(snapshot: RunStatusSnapshotDto['quality']): void;
  hydrateFromSnapshot(snapshot: RuntimeSnapshotInput): void;
  setRuntimeActions(actions: {
    resolveApproval?: (approvalId: string, approved: boolean) => void;
    cancelRun?: (runId: string) => void;
    settleRoutingRecommendation?: (id: string, status: 'accepted' | 'dismissed') => void;
    resolveNegotiation?: (sessionId: string, approved: boolean) => void;
    resolveCoordination?: (
      coordinationId: string,
      approved: boolean,
      action?: CoordinationRequestDto['recommendedAction'],
    ) => void;
    submitCoordinationResponse?: (coordinationId: string, response: unknown) => void;
  }): void;
  resetRuntime(): void;
}

// 서버 RunStatusSnapshot에서 store 복원에 필요한 최소 형태
export interface RuntimeSnapshotInput {
  activeOrchestratorRuns?: OrchestratorRunDto[];
  recentCompletedOrchestratorRuns?: OrchestratorRunDto[];
  activeSubAgentRuns?: SubAgentRunDto[];
  recentCompletedSubAgentRuns?: SubAgentRunDto[];
  recentFailedRuns?: Array<OrchestratorRunDto | SubAgentRunDto>;
  tracesByRunId?: Record<string, RunTraceEventDto[]>;
  manifestsById?: Record<string, RuntimeManifestSnapshotDto>;
  activeNegotiationSessions?: NegotiationSessionDto[];
  recentResolvedNegotiationSessions?: NegotiationSessionDto[];
  activeCoordinations?: CoordinationRequestDto[];
  recentResolvedCoordinations?: CoordinationRequestDto[];
  quality?: RunStatusSnapshotDto['quality'];
}

function isSubAgentRun(run: OrchestratorRunDto | SubAgentRunDto): run is SubAgentRunDto {
  return 'orchestratorRunId' in run;
}

export const useChatRuntimeStore = create<ChatRuntimeState>()((set, get) => ({
  orchestratorRuns: {},
  subAgentRuns: {},
  runTraceEvents: {},
  manifestSnapshots: {},
  approvalRequests: {},
  coordinationRequests: {},
  negotiationSessions: {},
  qualitySnapshot: undefined,
  fadingRunIds: {},
  resolveApproval: undefined,
  cancelRun: undefined,
  settleRoutingRecommendation: undefined,
  resolveNegotiation: undefined,
  resolveCoordination: undefined,
  submitCoordinationResponse: undefined,

  upsertOrchestratorRun: run =>
    set(state => ({
      orchestratorRuns: { ...state.orchestratorRuns, [run.id]: run },
    })),

  upsertSubAgentRun: run => {
    const prev = get().subAgentRuns[run.id];
    const becameTerminal = (!prev || isActiveStatus(prev.status)) && isTerminalStatus(run.status);
    set(state => ({
      subAgentRuns: { ...state.subAgentRuns, [run.id]: run },
      fadingRunIds: becameTerminal
        ? { ...state.fadingRunIds, [run.id]: run.completedAt ?? Date.now() }
        : state.fadingRunIds,
    }));
    // 유예 시간 후 fade 목록에서 제거 → 동적 워크플로에서 실시간 제외
    if (becameTerminal) {
      setTimeout(() => {
        set(state => {
          if (!(run.id in state.fadingRunIds)) return state;
          const next = { ...state.fadingRunIds };
          delete next[run.id];
          return { fadingRunIds: next };
        });
      }, FADE_GRACE_MS);
    }
  },

  appendRunTrace: event =>
    set(state => ({
      runTraceEvents: {
        ...state.runTraceEvents,
        [event.runId]: [...(state.runTraceEvents[event.runId] ?? []), event],
      },
    })),

  upsertManifestSnapshot: manifest =>
    set(state => ({
      manifestSnapshots: { ...state.manifestSnapshots, [manifest.id]: manifest },
    })),

  upsertApprovalRequest: approval =>
    set(state => ({
      approvalRequests: { ...state.approvalRequests, [approval.id]: approval },
    })),

  upsertCoordinationRequest: coordination =>
    set(state => ({
      coordinationRequests: { ...state.coordinationRequests, [coordination.id]: coordination },
    })),

  upsertNegotiationSession: session =>
    set(state => ({
      negotiationSessions: { ...state.negotiationSessions, [session.id]: session },
    })),

  upsertQualitySnapshot: snapshot => set({ qualitySnapshot: snapshot }),

  hydrateFromSnapshot: snapshot =>
    set(state => {
      const orchestratorRuns = { ...state.orchestratorRuns };
      const subAgentRuns = { ...state.subAgentRuns };
      for (const run of snapshot.activeOrchestratorRuns ?? []) orchestratorRuns[run.id] = run;
      for (const run of snapshot.recentCompletedOrchestratorRuns ?? [])
        orchestratorRuns[run.id] = run;
      for (const run of snapshot.activeSubAgentRuns ?? []) subAgentRuns[run.id] = run;
      for (const run of snapshot.recentCompletedSubAgentRuns ?? []) subAgentRuns[run.id] = run;
      for (const run of snapshot.recentFailedRuns ?? []) {
        if (isSubAgentRun(run)) subAgentRuns[run.id] = run;
        else orchestratorRuns[run.id] = run;
      }
      const negotiationSessions = { ...state.negotiationSessions };
      for (const session of snapshot.activeNegotiationSessions ?? [])
        negotiationSessions[session.id] = session;
      for (const session of snapshot.recentResolvedNegotiationSessions ?? [])
        negotiationSessions[session.id] = session;
      const coordinationRequests = { ...state.coordinationRequests };
      for (const coordination of snapshot.activeCoordinations ?? [])
        coordinationRequests[coordination.id] = coordination;
      for (const coordination of snapshot.recentResolvedCoordinations ?? [])
        coordinationRequests[coordination.id] = coordination;
      return {
        orchestratorRuns,
        subAgentRuns,
        runTraceEvents: { ...state.runTraceEvents, ...(snapshot.tracesByRunId ?? {}) },
        manifestSnapshots: { ...state.manifestSnapshots, ...(snapshot.manifestsById ?? {}) },
        coordinationRequests,
        negotiationSessions,
        qualitySnapshot: snapshot.quality ?? state.qualitySnapshot,
      };
    }),

  setRuntimeActions: actions => set(actions),

  resetRuntime: () =>
    set({
      orchestratorRuns: {},
      subAgentRuns: {},
      runTraceEvents: {},
      manifestSnapshots: {},
      approvalRequests: {},
      coordinationRequests: {},
      negotiationSessions: {},
      qualitySnapshot: undefined,
      fadingRunIds: {},
      resolveApproval: undefined,
      cancelRun: undefined,
      settleRoutingRecommendation: undefined,
      resolveNegotiation: undefined,
      resolveCoordination: undefined,
      submitCoordinationResponse: undefined,
    }),
}));

// ── 동적 워크플로 셀렉터 ─────────────────────────────────────────────────────
// Orchestrator → sub-agent 트리를 실시간 워크플로 그래프 모델로 변환한다.
// Preset에서 미리 정의된 강제 워크플로가 아니라, Orchestrator가 실행 중 만들어내는
// 동적 워크플로를 표현한다. terminal 상태 run은 fade 유예 시간 동안만 노출된다.

export interface DynamicWorkflowNode {
  id: string;
  orchestratorRunId: string;
  label: string;
  purpose: string;
  instruction: string;
  status: RunStatusDto;
  providerId?: string;
  model?: string;
  manifestSnapshotId?: string;
  flowId?: string;
  reasoningStream?: string;
  isActive: boolean;
  isFading: boolean;
  createdAt: number;
  completedAt?: number;
  output?: SubAgentRunDto['output'];
}

export interface DynamicWorkflowGroup {
  orchestrator: OrchestratorRunDto;
  nodes: DynamicWorkflowNode[];
}

export interface DynamicWorkflow {
  groups: DynamicWorkflowGroup[];
  nodes: DynamicWorkflowNode[];
  hasActivity: boolean;
}

export function selectDynamicWorkflow(
  state: Pick<ChatRuntimeState, 'subAgentRuns' | 'orchestratorRuns' | 'fadingRunIds'>,
): DynamicWorkflow {
  const { subAgentRuns, orchestratorRuns, fadingRunIds } = state;

  const visibleNodes: DynamicWorkflowNode[] = Object.values(subAgentRuns)
    .filter(run => isActiveStatus(run.status) || run.id in fadingRunIds)
    .map(run => ({
      id: run.id,
      orchestratorRunId: run.orchestratorRunId,
      label: run.label,
      purpose: run.purpose,
      instruction: run.instruction,
      status: run.status,
      providerId: run.providerId,
      model: run.model,
      manifestSnapshotId: run.manifestSnapshotId,
      flowId: run.flowId,
      reasoningStream: run.reasoningStream,
      isActive: isActiveStatus(run.status),
      isFading: run.id in fadingRunIds && !isActiveStatus(run.status),
      createdAt: run.createdAt,
      completedAt: run.completedAt,
      output: run.output,
    }))
    .sort((a, b) => a.createdAt - b.createdAt);

  const byOrchestrator = new Map<string, DynamicWorkflowNode[]>();
  for (const node of visibleNodes) {
    const list = byOrchestrator.get(node.orchestratorRunId) ?? [];
    list.push(node);
    byOrchestrator.set(node.orchestratorRunId, list);
  }

  const groups: DynamicWorkflowGroup[] = [];
  for (const [orchestratorRunId, nodes] of byOrchestrator) {
    const orchestrator = orchestratorRuns[orchestratorRunId];
    if (!orchestrator) continue;
    groups.push({ orchestrator, nodes });
  }
  groups.sort((a, b) => b.orchestrator.createdAt - a.orchestrator.createdAt);

  return {
    groups,
    nodes: visibleNodes,
    hasActivity: visibleNodes.length > 0,
  };
}
