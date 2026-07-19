import { describe, expect, it } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../snapshot/prompt-run-record.js';
import {
  RunStatusTimeline,
} from './run-status-timeline.js';

const orchestrator = (overrides: Partial<OrchestratorRun> = {}): OrchestratorRun => ({
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: '상태를 알려줘',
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

describe('RunStatusTimeline', () => {
  it('selects visible runs by lifecycle projection state', () => {
    const timeline = RunStatusTimeline.from({
      orchestratorRuns: [
        orchestrator({ id: 'orch-cancelled', status: 'cancelled', createdAt: 400 }),
        orchestrator({ id: 'orch-active', status: 'running', createdAt: 300 }),
        orchestrator({ id: 'orch-completed', status: 'completed', createdAt: 200 }),
        orchestrator({ id: 'orch-failed', status: 'failed', createdAt: 100 }),
      ],
      subAgentRuns: [
        subAgent({ id: 'sub-active', status: 'waiting_approval', createdAt: 250 }),
        subAgent({ id: 'sub-completed', status: 'completed', createdAt: 240 }),
        subAgent({ id: 'sub-failed', status: 'failed', createdAt: 230 }),
        subAgent({ id: 'sub-cancelled', status: 'cancelled', createdAt: 220 }),
      ],
    });

    expect(timeline.activeOrchestrators().map(run => run.id)).toEqual(['orch-active']);
    expect(timeline.activeSubAgents().map(run => run.id)).toEqual(['sub-active']);
    expect(timeline.recentCompletedOrchestrators().map(run => run.id)).toEqual(['orch-completed']);
    expect(timeline.recentCompletedSubAgents().map(run => run.id)).toEqual(['sub-completed']);
    expect(timeline.recentFailedRuns().map(run => run.id)).toEqual(['sub-failed', 'orch-failed']);
    expect([...timeline.visibleRunIds()]).toEqual([
      'orch-active',
      'sub-active',
      'orch-completed',
      'sub-completed',
      'sub-failed',
      'orch-failed',
    ]);
  });
});
