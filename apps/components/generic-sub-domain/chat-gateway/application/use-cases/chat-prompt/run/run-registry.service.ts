import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type { WorkspaceEditApprovalRequest } from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type { RuntimeManifestSnapshot } from '../../../../domain/prompt-run/index.js';
import type { PromptRunLookup } from '../../../ports/outbound/run/prompt-run-lookup.js';
import type { ChatRunClientPort } from '../../../ports/client/chat-client-port.js';
import type { RunGatewayPublisher } from '../../../ports/outbound/run/run-gateway-publisher.js';
import type { RunQualityObserver } from '../../../ports/outbound/run/run-quality-observer.js';
import type { RunSessionPersistence } from '../../../ports/outbound/run/run-session-persistence.js';
import type { RunStatusSnapshot } from '../../../../domain/prompt-run/index.js';
import type { RunStore } from '../../../ports/outbound/run/run-store.js';
import type { SessionPersistence } from '../../../ports/outbound/session/session-persistence.js';
import type {
  RoutingRecommendationDecision,
  PromptRunConsensusTraceEmission,
} from '../../../../domain/prompt-run/index.js';
import type { PromptRunCancellationExecutionStep } from '../../../../domain/prompt-run/index.js';
import { RunRegistryRecorders } from './run-registry-recorders.js';
import { PromptRunCancellationReadiness } from './prompt-run-cancellation-readiness.js';
import { RunRegistryStatusProjection } from './run-registry-status-projection.js';
import { RunRegistryConsensusTraceEmission } from './run-registry-consensus-trace-emission.js';
import type { PromptRunTerminalLifetimeNotifier } from '../prompt-run/lifetime/prompt-run-terminal-lifetime-notifier.js';
import type { PromptRunShadowModeBindingLifetimeOwner } from '../prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';

export class RunRegistryService {
  private readonly recorders: RunRegistryRecorders;
  private readonly cancellationReadiness: PromptRunCancellationReadiness;
  private readonly statusProjection: RunRegistryStatusProjection;
  private readonly consensusTraceEmission: RunRegistryConsensusTraceEmission;

  constructor(
    private readonly store: RunStore,
    private readonly publisher: RunGatewayPublisher,
    private readonly persistence: RunSessionPersistence,
    private readonly qualityObserver: RunQualityObserver,
    private readonly shadowBindingLifetime?: PromptRunShadowModeBindingLifetimeOwner,
  ) {
    const terminalNotifier: PromptRunTerminalLifetimeNotifier | undefined = shadowBindingLifetime
      ? {
          notify: input => {
            shadowBindingLifetime.terminal({ orchestratorRunId: input.orchestratorRunId });
          },
        }
      : undefined;
    this.recorders = RunRegistryRecorders.from({
      store,
      publisher,
      persistence,
      qualityObserver,
      terminalNotifier,
    });
    this.cancellationReadiness = PromptRunCancellationReadiness.from({ store });
    this.statusProjection = RunRegistryStatusProjection.from({
      store,
      qualityObserver,
    });
    this.consensusTraceEmission = RunRegistryConsensusTraceEmission.from({
      store,
      qualityObserver,
      traceRecorder: {
        record: (client, trace) => this.emitRunTrace(client, trace),
      },
    });
  }

  promptRunLookup(): PromptRunLookup {
    return this.store.promptRunLookup();
  }

  retainShadowModeBinding(input: {
    readonly orchestratorRunId: string;
    readonly reason: 'approval' | 'handoff_review';
  }): void {
    this.shadowBindingLifetime?.retain(input);
  }

  hasOrchestratorRun(runId: string): boolean {
    return this.store.hasOrchestratorRun(runId);
  }

  hasSubAgentRun(runId: string): boolean {
    return this.store.hasSubAgentRun(runId);
  }

  getOrchestratorRun(runId: string): OrchestratorRun | undefined {
    return this.store.getOrchestratorRun(runId);
  }

  getSubAgentRun(runId: string): SubAgentRun | undefined {
    return this.store.getSubAgentRun(runId);
  }

  markCancelled(runId: string): void {
    this.store.markCancelled(runId);
  }

  isCancelled(...runs: Array<OrchestratorRun | SubAgentRun | undefined>): boolean {
    return this.cancellationReadiness.isCancelled(...runs);
  }

  cancellationStep(
    ...runs: Array<OrchestratorRun | SubAgentRun | undefined>
  ): PromptRunCancellationExecutionStep {
    return this.cancellationReadiness.cancellationStep(...runs);
  }

  applyRoutingRecommendationDecision(decision: RoutingRecommendationDecision): void {
    this.qualityObserver.applyRoutingRecommendationDecision(decision);
  }

  publishOrchestratorRunUpdated(client: ChatRunClientPort, run: OrchestratorRun): void {
    this.publisher.orchestratorRunUpdated(client, run);
  }

  publishSubAgentRunUpdated(client: ChatRunClientPort, run: SubAgentRun): void {
    this.publisher.subAgentRunUpdated(client, run);
  }

  emitRunTrace(client: ChatRunClientPort, event: RunTraceEventDraft): RunTraceEvent {
    return this.recorders.emitTrace(client, event);
  }

  createOrchestratorRun(
    client: ChatRunClientPort,
    input: {
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
      content: string;
      contextRefs?: readonly PromptRunContextRef[];
    },
    persist?: SessionPersistence,
  ): OrchestratorRun {
    return this.recorders.createOrchestratorRun(client, input, persist);
  }

  appendOrchestratorReasoning(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    text: string,
  ): OrchestratorRun {
    return this.recorders.appendOrchestratorReasoning(client, run, text);
  }

  appendSubAgentReasoning(client: ChatRunClientPort, run: SubAgentRun, text: string): SubAgentRun {
    return this.recorders.appendSubAgentReasoning(client, run, text);
  }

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
  ): SubAgentRun {
    return this.recorders.createSubAgentRun(client, orchestratorRun, input);
  }

  updateSubAgentRun(
    client: ChatRunClientPort,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun {
    return this.recorders.updateSubAgentRun(client, run, patch);
  }

  updateOrchestratorRun(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    patch: OrchestratorRunPatch,
  ): OrchestratorRun {
    return this.recorders.updateOrchestratorRun(client, run, patch);
  }

  emitConsensusTrace(
    client: ChatRunClientPort,
    orchestratorRun: OrchestratorRun,
  ): PromptRunConsensusTraceEmission {
    return this.consensusTraceEmission.emit(client, orchestratorRun);
  }

  recordManifestSnapshot(client: ChatRunClientPort, manifest: RuntimeManifestSnapshot): void {
    this.store.recordManifestSnapshot(manifest);
    this.publisher.runtimeManifestSnapshotRecorded(client, manifest);
    this.persistence.appendManifest(manifest);
  }

  statusSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]): RunStatusSnapshot {
    return this.statusProjection.statusSnapshot(pendingApprovals);
  }

  publicStatusView(snapshot: RunStatusSnapshot) {
    return this.statusProjection.publicStatusView(snapshot);
  }
}
