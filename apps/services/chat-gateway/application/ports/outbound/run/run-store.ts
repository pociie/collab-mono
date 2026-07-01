import type {
  WorkspaceEditApprovalRequest,
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type { PromptRunLookup } from './prompt-run-lookup.js';
import type {
  PromptRunPublicStatusViewSnapshot,
  RunStatusSnapshot,
} from '../../../../domain/prompt-run/index.js';

export const RUN_STORE = Symbol('RUN_STORE');

export interface RunStore {
  promptRunLookup(): PromptRunLookup;
  hasOrchestratorRun(runId: string): boolean;
  hasSubAgentRun(runId: string): boolean;
  getOrchestratorRun(runId: string): OrchestratorRun | undefined;
  getSubAgentRun(runId: string): SubAgentRun | undefined;
  saveOrchestratorRun(run: OrchestratorRun): void;
  saveSubAgentRun(run: SubAgentRun): void;
  appendTrace(trace: RunTraceEvent): void;
  tracesFor(runId: string): readonly RunTraceEvent[];
  latestTrace(runId: string, type: RunTraceEvent['type']): RunTraceEvent | undefined;
  recordManifestSnapshot(manifest: RuntimeManifestSnapshot): void;
  markCancelled(runId: string): void;
  isCancelled(run: OrchestratorRun | SubAgentRun | undefined): boolean;
  consensusOutputsFor(orchestratorRun: OrchestratorRun): readonly SubAgentRun[];
  statusSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]): RunStatusSnapshot;
  publicStatusView(snapshot: RunStatusSnapshot): PromptRunPublicStatusViewSnapshot;
}
