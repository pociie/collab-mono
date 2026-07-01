import type {
  RuntimeManifestSnapshot,
} from '../runtime/prompt-run-runtime-manifest.js';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../snapshot/prompt-run-record.js';
import type {
  WorkspaceEditApprovalRequest,
} from '../workspace-edit/workspace-edit-approval-request-types.js';
import type {
  RunStatusSnapshot,
} from './run-status-snapshot.js';
import {
  RunStatusTimeline,
} from './run-status-timeline.js';

export interface RunStatusSnapshotProjectionInput {
  readonly orchestratorRuns: Iterable<OrchestratorRun>;
  readonly subAgentRuns: Iterable<SubAgentRun>;
  readonly manifests: Iterable<readonly [string, RuntimeManifestSnapshot]>;
  readonly pendingApprovals: readonly WorkspaceEditApprovalRequest[];
  readonly tracesFor: (runId: string) => readonly RunTraceEvent[];
}

export class RunStatusSnapshotProjection {
  static from(input: RunStatusSnapshotProjectionInput): RunStatusSnapshot {
    const timeline = RunStatusTimeline.from(input);
    const activeOrchestratorRuns = timeline.activeOrchestrators();
    const activeSubAgentRuns = timeline.activeSubAgents();
    const recentCompletedOrchestratorRuns = timeline.recentCompletedOrchestrators();
    const recentCompletedSubAgentRuns = timeline.recentCompletedSubAgents();
    const recentFailedRuns = timeline.recentFailedRuns();
    const tracesByRunId: Record<string, RunTraceEvent[]> = {};
    for (const id of timeline.visibleRunIds()) tracesByRunId[id] = [...input.tracesFor(id)].slice(-20);
    return {
      now: new Date().toISOString(),
      activeOrchestratorRuns,
      activeSubAgentRuns,
      recentCompletedOrchestratorRuns,
      recentCompletedSubAgentRuns,
      recentFailedRuns,
      tracesByRunId,
      manifestsById: Object.fromEntries(input.manifests),
      pendingApprovals: [...input.pendingApprovals],
      activeCoordinations: [],
      recentResolvedCoordinations: [],
      activeNegotiationSessions: [],
      recentResolvedNegotiationSessions: [],
    };
  }
}
