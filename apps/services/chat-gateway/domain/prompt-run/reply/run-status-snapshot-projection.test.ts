import { describe, expect, it } from 'vitest';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../snapshot/prompt-run-record.js';
import {
  RunStatusSnapshotProjection,
} from './run-status-snapshot-projection.js';

const orchestrator = (overrides: Partial<OrchestratorRun> = {}): OrchestratorRun => ({
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: '작업 상태를 알려줘',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 100,
  ...overrides,
});

const subAgent = (overrides: Partial<SubAgentRun> = {}): SubAgentRun => ({
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Reviewer',
  purpose: '검토',
  instruction: '검토해줘',
  status: 'completed',
  contextRefs: [],
  createdAt: 90,
  ...overrides,
});

const trace = (index: number, overrides: Partial<RunTraceEvent> = {}): RunTraceEvent => ({
  id: `trace-${index}`,
  runId: 'orch-1',
  runKind: 'orchestrator',
  ts: index,
  type: 'reasoning_delta',
  status: 'running',
  summary: `trace ${index}`,
  ...overrides,
});

describe('RunStatusSnapshotProjection', () => {
  it('projects active, recent, failed, manifest, approval, and visible trace snapshots', () => {
    const traces = Array.from({ length: 22 }, (_, index) => trace(index + 1));

    const snapshot = RunStatusSnapshotProjection.from({
      orchestratorRuns: [
        orchestrator({ id: 'orch-active', status: 'running', createdAt: 300 }),
        orchestrator({ id: 'orch-completed', status: 'completed', createdAt: 200 }),
        orchestrator({ id: 'orch-failed', status: 'failed', createdAt: 100 }),
      ],
      subAgentRuns: [
        subAgent({ id: 'sub-active', status: 'waiting_approval', createdAt: 250 }),
        subAgent({ id: 'sub-completed', status: 'completed', createdAt: 240 }),
        subAgent({ id: 'sub-failed', status: 'failed', createdAt: 230 }),
      ],
      manifests: [['manifest-1', {
        id: 'manifest-1',
        runId: 'sub-active',
        skills: [],
        mcps: [],
        initScripts: [],
      }]],
      pendingApprovals: [{
        id: 'approval-1',
        orchestratorRunId: 'orch-active',
        subAgentRunId: 'sub-active',
        requestRefId: 'req-1',
        title: '승인',
        summary: '파일 변경 승인',
        reason: 'workspace_edit',
        action: 'workspace_edit',
        status: 'pending',
        requestedAt: 400,
      }],
      tracesFor: runId => runId === 'orch-active' ? traces : [],
    });

    expect(snapshot.activeOrchestratorRuns.map(run => run.id)).toEqual(['orch-active']);
    expect(snapshot.activeSubAgentRuns.map(run => run.id)).toEqual(['sub-active']);
    expect(snapshot.recentCompletedOrchestratorRuns.map(run => run.id)).toEqual(['orch-completed']);
    expect(snapshot.recentCompletedSubAgentRuns.map(run => run.id)).toEqual(['sub-completed']);
    expect(snapshot.recentFailedRuns.map(run => run.id)).toEqual(['sub-failed', 'orch-failed']);
    expect(snapshot.tracesByRunId['orch-active']?.map(item => item.id)).toEqual(
      traces.slice(-20).map(item => item.id),
    );
    expect(snapshot.manifestsById['manifest-1']?.runId).toBe('sub-active');
    expect(snapshot.pendingApprovals.map(approval => approval.id)).toEqual(['approval-1']);
  });
});
