import type {
  WorkspaceEditApprovalRequest,
  OrchestratorRunPatch,
  OrchestratorRun,
  PromptRunContextRef,
  PromptRunRequestRef,
  PromptRunTaskRef,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRunPatch,
  SubAgentRun,
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type { PromptRunLookup } from './prompt-run-lookup.js';
import type { PromptRunPresenceLookup } from './prompt-run-presence-lookup.js';
import type { SessionPersistence } from '../session/session-persistence.js';
import type { ChatRunClientPort } from '../../client/chat-client-port.js';
import type {
  PromptRunPublicStatusViewSnapshot,
  RunStatusSnapshot,
  PromptRunCancellationExecutionStep,
  PromptRunConsensusTraceEmission,
} from '../../../../domain/prompt-run/index.js';

export interface PromptRunLookupReader {
  promptRunLookup(): PromptRunLookup;
}

export interface OrchestratorRunCreator {
  createOrchestratorRun(
    client: ChatRunClientPort,
    input: {
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
      content: string;
      contextRefs?: readonly PromptRunContextRef[];
    },
    persist?: SessionPersistence,
  ): OrchestratorRun;
}

export interface SubAgentRunCreator {
  createSubAgentRun(
    client: ChatRunClientPort,
    orchestratorRun: OrchestratorRun,
    input: {
      label: string;
      purpose: string;
      instruction: string;
      contextRefs?: readonly PromptRunContextRef[];
      providerId?: string;
      model?: string;
      flowId?: string;
    },
  ): SubAgentRun;
}

export interface RunTraceRecorder {
  emitRunTrace(client: ChatRunClientPort, event: RunTraceEventDraft): RunTraceEvent;
}

export interface SubAgentRunWriter {
  updateSubAgentRun(
    client: ChatRunClientPort,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun;
}

export interface SubAgentRunReasoningWriter {
  appendSubAgentReasoning(
    client: ChatRunClientPort,
    run: SubAgentRun,
    message: string,
  ): SubAgentRun;
}

export interface OrchestratorRunWriter {
  updateOrchestratorRun(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    patch: OrchestratorRunPatch,
  ): OrchestratorRun;
}

export interface OrchestratorRunReasoningWriter {
  appendOrchestratorReasoning(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    message: string,
  ): OrchestratorRun;
}

export interface ManifestSnapshotRecorder {
  recordManifestSnapshot(client: ChatRunClientPort, manifest: RuntimeManifestSnapshot): void;
}

export interface ConsensusTraceRecorder {
  emitConsensusTrace(
    client: ChatRunClientPort,
    orchestratorRun: OrchestratorRun,
  ): PromptRunConsensusTraceEmission;
}

export interface RunCancellationReader {
  isCancelled(orchestratorRun: OrchestratorRun, run: SubAgentRun): boolean;
}

export interface RunCancellationDecisionReader {
  cancellationStep(
    orchestratorRun: OrchestratorRun,
    run: SubAgentRun,
  ): PromptRunCancellationExecutionStep;
}

export interface RunStatusReporter {
  statusSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]): RunStatusSnapshot;
  publicStatusView(snapshot: RunStatusSnapshot): PromptRunPublicStatusViewSnapshot;
}

export interface RunOpeningCollaboration extends OrchestratorRunCreator, RunTraceRecorder {}
export interface SubAgentRunOpeningCollaboration extends SubAgentRunCreator {}
export interface RunTraceCollaboration extends RunTraceRecorder {}
export interface SubAgentReasoningTraceCollaboration
  extends SubAgentRunReasoningWriter, RunTraceRecorder {}
export interface SubAgentRunTraceCollaboration extends SubAgentRunWriter, RunTraceRecorder {}
export interface RuntimeStreamCollaboration
  extends
    RunCancellationReader,
    RunCancellationDecisionReader,
    SubAgentRunReasoningWriter,
    RunTraceRecorder {}
export interface RunTransitionCollaboration extends SubAgentRunWriter, OrchestratorRunWriter {}
export interface RunGateSettlementCollaboration
  extends SubAgentRunWriter, OrchestratorRunWriter, RunTraceRecorder {}
export interface RuntimeClaimBindingCollaboration
  extends OrchestratorRunWriter, OrchestratorRunReasoningWriter, RunTraceRecorder {}
export interface PromptRunRouteExecutionRunAccess
  extends
    PromptRunPresenceLookup,
    RunOpeningCollaboration,
    RuntimeClaimBindingCollaboration,
    PromptRunLookupReader {}
export interface SubAgentRunCompletionCollaboration extends SubAgentRunWriter, RunTraceRecorder {}
export interface OrchestratorRunCompletionCollaboration extends OrchestratorRunWriter {}
export interface RunFailureCollaboration
  extends SubAgentRunWriter, OrchestratorRunWriter, RunTraceRecorder {}
export interface ManifestRecordingCollaboration
  extends ManifestSnapshotRecorder, SubAgentRunWriter, RunTraceRecorder {}
export interface ConsensusGateTraceCollaboration extends ConsensusTraceRecorder, RunTraceRecorder {}
