import { describe, expect, it } from 'vitest';
import type {
  WorkspaceEditApprovalRequest,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunPublicStatusViewSnapshot,
  RunStatusSnapshot,
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  RunGatewayPublisher,
} from '../../../ports/outbound/run/run-gateway-publisher.js';
import type {
  RunQualityObserver,
} from '../../../ports/outbound/run/run-quality-observer.js';
import type {
  RunSessionPersistence,
} from '../../../ports/outbound/run/run-session-persistence.js';
import type {
  RunStore,
} from '../../../ports/outbound/run/run-store.js';
import { RunRegistryService } from './run-registry.service.js';

const client: ChatRunClientPort = { emit() {} };

describe('RunRegistryService', () => {
  it('updates an orchestrator from the latest stored snapshot after sub-agent delegation', () => {
    const store = new FakeRunStore();
    const runs = new RunRegistryService(
      store,
      noopPublisher,
      noopPersistence,
      noopQualityObserver,
    );
    const requestRef = { id: 'req-1', label: 'request', excerpt: '작업해줘' };

    const orchestrator = runs.createOrchestratorRun(client, {
      requestRef,
      content: '작업해줘',
    });
    const subAgent = runs.createSubAgentRun(client, orchestrator, {
      label: 'Worker',
      purpose: '작업',
      instruction: '작업해줘',
    });

    runs.updateOrchestratorRun(client, orchestrator, {
      status: 'completed',
      completedAt: 123,
      finalAnswer: '완료',
    });

    expect(store.getOrchestratorRun(orchestrator.id)?.subAgentRunIds).toEqual([subAgent.id]);
  });

  it('reports cancellation when any participating run has been cancelled', () => {
    const store = new FakeRunStore();
    const runs = new RunRegistryService(
      store,
      noopPublisher,
      noopPersistence,
      noopQualityObserver,
    );

    expect(runs.isCancelled(
      { id: 'orch-1', status: 'running' } as OrchestratorRun,
      { id: 'sub-1', status: 'cancelled' } as SubAgentRun,
    )).toBe(true);
    expect(runs.cancellationStep(
      { id: 'orch-1', status: 'running' } as OrchestratorRun,
      { id: 'sub-1', status: 'cancelled' } as SubAgentRun,
    )).toEqual({ kind: 'stop_execution' });
    expect(runs.isCancelled(
      { id: 'orch-1', status: 'running' } as OrchestratorRun,
      { id: 'sub-1', status: 'running' } as SubAgentRun,
    )).toBe(false);
    expect(runs.cancellationStep(
      { id: 'orch-1', status: 'running' } as OrchestratorRun,
      { id: 'sub-1', status: 'running' } as SubAgentRun,
    )).toEqual({ kind: 'continue_execution' });
  });
});

class FakeRunStore implements RunStore {
  private readonly orchestrators = new Map<string, OrchestratorRun>();
  private readonly subAgents = new Map<string, SubAgentRun>();
  private readonly traces = new Map<string, RunTraceEvent[]>();

  promptRunLookup() {
    return {
      orchestratorRunById: (runId: string) => this.orchestrators.get(runId),
      subAgentRunById: (runId: string) => this.subAgents.get(runId),
    };
  }

  hasOrchestratorRun(runId: string): boolean {
    return this.orchestrators.has(runId);
  }

  hasSubAgentRun(runId: string): boolean {
    return this.subAgents.has(runId);
  }

  getOrchestratorRun(runId: string): OrchestratorRun | undefined {
    return this.orchestrators.get(runId);
  }

  getSubAgentRun(runId: string): SubAgentRun | undefined {
    return this.subAgents.get(runId);
  }

  saveOrchestratorRun(run: OrchestratorRun): void {
    this.orchestrators.set(run.id, run);
  }

  saveSubAgentRun(run: SubAgentRun): void {
    this.subAgents.set(run.id, run);
  }

  appendTrace(trace: RunTraceEvent): void {
    this.traces.set(trace.runId, [...(this.traces.get(trace.runId) ?? []), trace]);
  }

  tracesFor(runId: string): readonly RunTraceEvent[] {
    return this.traces.get(runId) ?? [];
  }

  latestTrace(runId: string, type: RunTraceEvent['type']): RunTraceEvent | undefined {
    return [...this.tracesFor(runId)].reverse().find(trace => trace.type === type);
  }

  recordManifestSnapshot(_manifest: RuntimeManifestSnapshot): void {}

  markCancelled(_runId: string): void {}

  isCancelled(run: OrchestratorRun | SubAgentRun | undefined): boolean {
    return run?.status === 'cancelled';
  }

  consensusOutputsFor(orchestratorRun: OrchestratorRun): readonly SubAgentRun[] {
    return orchestratorRun.subAgentRunIds
      .map(runId => this.subAgents.get(runId))
      .filter((run): run is SubAgentRun => Boolean(run?.output));
  }

  statusSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]) {
    return {
      now: new Date(0).toISOString(),
      activeOrchestratorRuns: [],
      activeSubAgentRuns: [],
      recentCompletedOrchestratorRuns: [],
      recentCompletedSubAgentRuns: [],
      recentFailedRuns: [],
      tracesByRunId: {},
      manifestsById: {},
      pendingApprovals: [...pendingApprovals],
      activeCoordinations: [],
      recentResolvedCoordinations: [],
      activeNegotiationSessions: [],
      recentResolvedNegotiationSessions: [],
    };
  }

  publicStatusView(snapshot: RunStatusSnapshot): PromptRunPublicStatusViewSnapshot {
    return publicStatusView(snapshot.now);
  }
}

function publicStatusView(now: string): PromptRunPublicStatusViewSnapshot {
  return {
    now,
    counts: {
      activeOrchestratorRuns: 0,
      activeSubAgentRuns: 0,
      pendingApprovals: 0,
      activeNegotiations: 0,
      recentCompleted: 0,
      recentFailed: 0,
    },
    activeTasks: [],
    pendingApprovals: [],
    activeNegotiations: [],
    contextEvidence: {
      schemaVersion: 1,
      generatedAt: now,
      source: 'runtime_inspection',
      summary: {
        requirementCount: 0,
        missingRequirementCount: 0,
        partialRequirementCount: 0,
        satisfiedRequirementCount: 0,
        candidateCount: 0,
        loadedCandidateCount: 0,
        activeContextRequestCount: 0,
        staleNegotiationCount: 0,
        manifestSnapshotCount: 0,
        runTraceEventCount: 0,
        contextRequestedCount: 0,
      },
      requirements: [],
      candidates: [],
      resolutions: [],
      coordinations: [],
      activeNegotiations: [],
      eventSummary: {},
      actions: [],
    },
    recentCompleted: [],
    recentFailed: [],
  };
}

const noopPublisher: RunGatewayPublisher = {
  orchestratorRunStarted() {},
  orchestratorRunUpdated() {},
  subAgentRunStarted() {},
  subAgentRunUpdated() {},
  runTraceRecorded() {},
  runtimeManifestSnapshotRecorded() {},
};

const noopPersistence: RunSessionPersistence = {
  attachOrchestratorRun() {},
  attachSubAgentRun() {},
  appendTrace() {},
  updateRunStatus() {},
  appendRunOutput() {},
  appendAssistantMessage() {},
  appendManifest() {},
};

const noopQualityObserver: RunQualityObserver = {
  consensusTraceFor: () => undefined,
  recordSubAgentObservation() {},
  recordOrchestratorObservation() {},
  qualitySnapshot: () => ({
    profileCount: 0,
    pendingProposalCount: 0,
    pendingHandoffReloadRequestCount: 0,
    blockingHandoffReloadRequestCount: 0,
    handoffReloadRequests: [],
    profiles: [],
  }),
  applyRoutingRecommendationDecision() {},
};
