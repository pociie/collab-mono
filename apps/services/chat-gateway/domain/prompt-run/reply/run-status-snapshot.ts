import type {
  CoordinationNegotiationSessionRecord,
  CoordinationRequest,
} from '../../coordination/index.js';
import type {
  RunQualityProjectedSnapshot,
} from '../../run-quality/index.js';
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

export interface RunStatusSnapshot {
  readonly now: string;
  readonly activeOrchestratorRuns: readonly OrchestratorRun[];
  readonly activeSubAgentRuns: readonly SubAgentRun[];
  readonly recentCompletedOrchestratorRuns: readonly OrchestratorRun[];
  readonly recentCompletedSubAgentRuns: readonly SubAgentRun[];
  readonly recentFailedRuns: ReadonlyArray<OrchestratorRun | SubAgentRun>;
  readonly tracesByRunId: Readonly<Record<string, readonly RunTraceEvent[]>>;
  readonly manifestsById: Readonly<Record<string, RuntimeManifestSnapshot>>;
  readonly pendingApprovals: readonly WorkspaceEditApprovalRequest[];
  readonly activeCoordinations: readonly CoordinationRequest[];
  readonly recentResolvedCoordinations: readonly CoordinationRequest[];
  readonly activeNegotiationSessions: readonly CoordinationNegotiationSessionRecord[];
  readonly recentResolvedNegotiationSessions: readonly CoordinationNegotiationSessionRecord[];
  readonly quality?: RunQualityProjectedSnapshot;
}
