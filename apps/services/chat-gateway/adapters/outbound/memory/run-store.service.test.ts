import { describe, expect, it } from 'vitest';
import type {
  WorkspaceEditApprovalRequest,
} from '../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../domain/prompt-run/index.js';
import { RunStoreService } from './run-store.service.js';

const orchestrator = (overrides: Partial<OrchestratorRun> = {}): OrchestratorRun => ({
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Explain the current run status',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1', 'sub-scaffold'],
  createdAt: 10,
  ...overrides,
});

const subAgent = (overrides: Partial<SubAgentRun> = {}): SubAgentRun => ({
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Status reporter',
  purpose: 'report',
  instruction: 'Summarize current progress',
  status: 'completed',
  contextRefs: [],
  output: {
    kind: 'text',
    summary: 'Status complete',
    content: 'The run is healthy.',
  },
  createdAt: 9,
  ...overrides,
});

const trace = (overrides: Partial<RunTraceEvent> = {}): RunTraceEvent => ({
  id: 'trace-1',
  runId: 'orch-1',
  runKind: 'orchestrator',
  ts: 11,
  type: 'routing_decision',
  status: 'success',
  summary: 'Route selected',
  ...overrides,
});

describe('RunStoreService', () => {
  it('projects run status snapshots and public status views from stored runs', () => {
    const store = new RunStoreService();
    store.saveOrchestratorRun(orchestrator());
    store.saveSubAgentRun(subAgent());
    store.appendTrace(trace());
    const approval: WorkspaceEditApprovalRequest = {
      id: 'approval-1',
      orchestratorRunId: 'orch-1',
      subAgentRunId: 'sub-1',
      requestRefId: 'req-1',
      title: 'Workspace approval',
      summary: 'Approve files',
      reason: 'workspace_edit',
      action: 'workspace_edit',
      status: 'pending',
      requestedAt: 12,
    };

    const snapshot = store.statusSnapshot([approval]);
    const publicView = store.publicStatusView(snapshot);

    expect(snapshot.activeOrchestratorRuns).toHaveLength(1);
    expect(snapshot.recentCompletedSubAgentRuns).toHaveLength(1);
    expect(snapshot.tracesByRunId['orch-1']).toEqual([expect.objectContaining({
      summary: 'Route selected',
    })]);
    expect(publicView).toMatchObject({
      counts: {
        activeOrchestratorRuns: 1,
        activeSubAgentRuns: 0,
        pendingApprovals: 1,
        recentCompleted: 1,
      },
      activeTasks: [{
        request: 'Explain the current run status',
        subAgents: [{
          label: 'Status reporter',
          outputSummary: 'Status complete',
        }],
      }],
      pendingApprovals: [{
        title: 'Workspace approval',
        fileCount: 0,
      }],
    });
  });

  it('excludes scaffold-only sub-agent outputs from consensus sources', () => {
    const store = new RunStoreService();
    const run = orchestrator();
    store.saveOrchestratorRun(run);
    store.saveSubAgentRun(subAgent());
    store.saveSubAgentRun(subAgent({
      id: 'sub-scaffold',
      output: {
        kind: 'structured',
        summary: 'Scaffold only',
        data: { scaffoldOnly: true },
      },
    }));

    expect(store.consensusOutputsFor(run).map(output => output.id)).toEqual(['sub-1']);
  });
});
