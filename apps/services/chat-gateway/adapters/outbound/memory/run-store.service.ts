import { Injectable } from '@nestjs/common';
import type {
  WorkspaceEditApprovalRequest,
} from '../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../domain/prompt-run/index.js';
import type {
  RuntimeManifestSnapshot,
} from '../../../domain/prompt-run/index.js';
import type { PromptRunLookup } from '../../../application/ports/outbound/run/prompt-run-lookup.js';
import type { RunStatusSnapshot } from '../../../domain/prompt-run/index.js';
import type { RunStore } from '../../../application/ports/outbound/run/run-store.js';
import {
  PromptRunPublicStatusView,
  PromptRunLifecycle,
  PromptRun,
  isConsensusOutputSource,
} from '../../../domain/prompt-run/index.js';
import { RunStatusSnapshotProjection } from './run-status-snapshot-projection.js';

@Injectable()
export class RunStoreService implements RunStore {
  private readonly orchestratorRuns = new Map<string, OrchestratorRun>();
  private readonly subAgentRuns = new Map<string, SubAgentRun>();
  private readonly runTraceEvents = new Map<string, RunTraceEvent[]>();
  private readonly manifestSnapshots = new Map<string, RuntimeManifestSnapshot>();
  private readonly cancelledRunIds = new Set<string>();

  promptRunLookup(): PromptRunLookup {
    return {
      orchestratorRunById: runId => this.orchestratorRuns.get(runId),
      subAgentRunById: runId => this.subAgentRuns.get(runId),
    };
  }

  hasOrchestratorRun(runId: string): boolean {
    return this.orchestratorRuns.has(runId);
  }

  hasSubAgentRun(runId: string): boolean {
    return this.subAgentRuns.has(runId);
  }

  getOrchestratorRun(runId: string): OrchestratorRun | undefined {
    return this.orchestratorRuns.get(runId);
  }

  getSubAgentRun(runId: string): SubAgentRun | undefined {
    return this.subAgentRuns.get(runId);
  }

  saveOrchestratorRun(run: OrchestratorRun): void {
    this.orchestratorRuns.set(run.id, run);
  }

  saveSubAgentRun(run: SubAgentRun): void {
    this.subAgentRuns.set(run.id, run);
  }

  appendTrace(trace: RunTraceEvent): void {
    this.runTraceEvents.set(trace.runId, [...(this.runTraceEvents.get(trace.runId) ?? []), trace]);
  }

  tracesFor(runId: string): readonly RunTraceEvent[] {
    return this.runTraceEvents.get(runId) ?? [];
  }

  latestTrace(runId: string, type: RunTraceEvent['type']): RunTraceEvent | undefined {
    return [...this.tracesFor(runId)].reverse().find(trace => trace.type === type);
  }

  recordManifestSnapshot(manifest: RuntimeManifestSnapshot): void {
    this.manifestSnapshots.set(manifest.id, manifest);
  }

  markCancelled(runId: string): void {
    this.cancelledRunIds.add(runId);
  }

  isCancelled(run: OrchestratorRun | SubAgentRun | undefined): boolean {
    return Boolean(run && (
      PromptRunLifecycle.at(run.status).cancellationState().preventsFurtherWork() ||
      this.cancelledRunIds.has(run.id)
    ));
  }

  consensusOutputsFor(orchestratorRun: OrchestratorRun): readonly SubAgentRun[] {
    const subAgentRuns = orchestratorRun.subAgentRunIds
      .map(id => this.subAgentRuns.get(id))
      .filter((run): run is SubAgentRun => run !== undefined);

    return PromptRun
      .rehydrate({ orchestratorRun, subAgentRuns })
      .subAgentRunSelection()
      .candidatesMatching(run => Boolean(run.output) && isConsensusOutputSource(run));
  }

  statusSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]): RunStatusSnapshot {
    return RunStatusSnapshotProjection.from({
      orchestratorRuns: this.orchestratorRuns.values(),
      subAgentRuns: this.subAgentRuns.values(),
      manifests: this.manifestSnapshots,
      pendingApprovals,
      tracesFor: runId => this.tracesFor(runId),
    });
  }

  publicStatusView(snapshot: RunStatusSnapshot) {
    return PromptRunPublicStatusView.from({
      snapshot,
      subAgentRunById: runId => this.subAgentRuns.get(runId),
    });
  }
}
