import { describe, expect, it } from 'vitest';
import {
  PromptRunPublicStatusView,
} from './prompt-run-public-status-view.js';
import type {
  PromptRunPublicStatusSnapshot,
} from './prompt-run-public-status-view.js';

function snapshot(overrides: Partial<PromptRunPublicStatusSnapshot> = {}): PromptRunPublicStatusSnapshot {
  return {
    now: '2026-07-01T00:00:00.000Z',
    activeOrchestratorRuns: [],
    activeSubAgentRuns: [],
    recentCompletedOrchestratorRuns: [],
    recentCompletedSubAgentRuns: [],
    recentFailedRuns: [],
    tracesByRunId: {},
    manifestsById: {},
    pendingApprovals: [],
    activeCoordinations: [],
    recentResolvedCoordinations: [],
    activeNegotiationSessions: [],
    recentResolvedNegotiationSessions: [],
    ...overrides,
  };
}

describe('PromptRunPublicStatusView', () => {
  it('projects run status into a compact client-visible view', () => {
    const view = PromptRunPublicStatusView.from({
      snapshot: snapshot({
        activeOrchestratorRuns: [{
          id: 'orch-1',
          userInstruction: '  Summarize   current   status for the workspace  ',
          status: 'running',
          subAgentRunIds: ['sub-1'],
        }],
        recentCompletedSubAgentRuns: [{
          id: 'sub-1',
          orchestratorRunId: 'orch-1',
          label: 'Planner',
          purpose: 'planning',
          instruction: '  inspect   plan evidence  ',
          status: 'completed',
          output: {
            summary: 'Plan ready',
            content: 'The plan evidence is healthy.',
          },
        }],
        tracesByRunId: {
          'orch-1': [{
            id: 'trace-1',
            runId: 'orch-1',
            runKind: 'orchestrator',
            ts: 1000,
            type: 'routing_decision',
            status: 'success',
            summary: 'Route selected',
          }],
        },
        pendingApprovals: [{
          status: 'pending',
          title: 'Workspace edit',
          summary: 'Approve file changes',
          reason: 'workspace_edit',
          action: 'workspace_edit',
          files: [{ path: 'docs/README.md' }],
        }],
      }),
      subAgentRunById: runId => runId === 'sub-1' ? {
        id: 'sub-1',
        orchestratorRunId: 'orch-1',
        label: 'Planner',
        purpose: 'planning',
        instruction: 'inspect plan evidence',
        status: 'completed',
        output: {
          summary: 'Plan ready',
          content: 'The plan evidence is healthy.',
        },
      } : undefined,
    });

    expect(view).toMatchObject({
      counts: {
        activeOrchestratorRuns: 1,
        pendingApprovals: 1,
        recentCompleted: 1,
      },
      activeTasks: [{
        request: 'Summarize current status for the workspace',
        phase: [{
          phase: 'routing_decision',
          status: 'success',
          summary: 'Route selected',
        }],
        subAgents: [{
          label: 'Planner',
          instruction: 'inspect plan evidence',
          outputSummary: 'Plan ready',
        }],
      }],
      pendingApprovals: [{
        title: 'Workspace edit',
        fileCount: 1,
      }],
    });
  });

  it('uses active coordinations before negotiation sessions for visible negotiation counts', () => {
    const view = PromptRunPublicStatusView.from({
      snapshot: snapshot({
        activeCoordinations: [{
          id: 'coord-1',
          orchestratorRunId: 'orch-1',
          status: 'open',
          title: 'Choose direction',
          summary: 'Select a design direction.',
          kind: 'context_request',
          recommendedAction: 'request_context',
          proposals: [{ id: 'proposal-1' }, { id: 'proposal-2' }],
          responses: [],
          updatedAt: 1000,
        }],
        activeNegotiationSessions: [{
          id: 'nego-1',
          title: 'Fallback negotiation',
          summary: 'Should not be used while active coordination exists.',
          kind: 'permission_gate',
          recommendedAction: 'promote_to_approval',
          rounds: [{ proposals: [{ id: 'proposal-x' }] }],
        }],
      }),
      subAgentRunById: () => undefined,
    });

    expect(view.counts.activeNegotiations).toBe(1);
    expect(view.activeNegotiations).toEqual([{
      title: 'Choose direction',
      summary: 'Select a design direction.',
      kind: 'context_request',
      recommendedAction: 'request_context',
      proposalCount: 2,
    }]);
  });
});
