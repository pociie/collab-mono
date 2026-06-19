import { create } from 'zustand';
import type {
  ApprovalRequestDto,
  OrchestratorRunDto,
  RunTraceEventDto,
  RuntimeManifestSnapshotDto,
  SubAgentRunDto,
} from './chat-session-contract';

interface ChatRuntimeState {
  orchestratorRuns: Record<string, OrchestratorRunDto>;
  subAgentRuns: Record<string, SubAgentRunDto>;
  runTraceEvents: Record<string, RunTraceEventDto[]>;
  manifestSnapshots: Record<string, RuntimeManifestSnapshotDto>;
  approvalRequests: Record<string, ApprovalRequestDto>;
  resolveApproval?: (approvalId: string, approved: boolean) => void;
  cancelRun?: (runId: string) => void;

  upsertOrchestratorRun(run: OrchestratorRunDto): void;
  upsertSubAgentRun(run: SubAgentRunDto): void;
  appendRunTrace(event: RunTraceEventDto): void;
  upsertManifestSnapshot(manifest: RuntimeManifestSnapshotDto): void;
  upsertApprovalRequest(approval: ApprovalRequestDto): void;
  setRuntimeActions(actions: {
    resolveApproval?: (approvalId: string, approved: boolean) => void;
    cancelRun?: (runId: string) => void;
  }): void;
  resetRuntime(): void;
}

export const useChatRuntimeStore = create<ChatRuntimeState>()(set => ({
  orchestratorRuns: {},
  subAgentRuns: {},
  runTraceEvents: {},
  manifestSnapshots: {},
  approvalRequests: {},
  resolveApproval: undefined,
  cancelRun: undefined,

  upsertOrchestratorRun: run => set(state => ({
    orchestratorRuns: { ...state.orchestratorRuns, [run.id]: run },
  })),

  upsertSubAgentRun: run => set(state => ({
    subAgentRuns: { ...state.subAgentRuns, [run.id]: run },
  })),

  appendRunTrace: event => set(state => ({
    runTraceEvents: {
      ...state.runTraceEvents,
      [event.runId]: [...(state.runTraceEvents[event.runId] ?? []), event],
    },
  })),

  upsertManifestSnapshot: manifest => set(state => ({
    manifestSnapshots: { ...state.manifestSnapshots, [manifest.id]: manifest },
  })),

  upsertApprovalRequest: approval => set(state => ({
    approvalRequests: { ...state.approvalRequests, [approval.id]: approval },
  })),

  setRuntimeActions: actions => set(actions),

  resetRuntime: () => set({
    orchestratorRuns: {},
    subAgentRuns: {},
    runTraceEvents: {},
    manifestSnapshots: {},
    approvalRequests: {},
    resolveApproval: undefined,
    cancelRun: undefined,
  }),
}));
