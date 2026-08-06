import { describe, expect, it } from 'vitest';
import { RuntimeWorkSessionCompatibility } from './runtime-work-session.js';

describe('RuntimeWorkSessionCompatibility', () => {
  it('records the orchestrator as coordination-only without implementation authority', () => {
    const result = RuntimeWorkSessionCompatibility.orchestratorBinding({
      sessionId: 'session-1',
      runId: 'run-orchestrator',
      agentId: 'orchestrator',
      objective: 'Coordinate the task.',
      createdAt: '2026-08-06T00:00:00.000Z',
    });

    expect(result.binding).toMatchObject({
      responsibilityClass: 'orchestrator',
      authorityMode: 'coordination_only',
      commitBoundary: 'none',
    });
    expect(result.binding.nonAuthority).toContain('implementation_write');
    expect(result.assignment.writeScope).toEqual([]);
  });

  it('keeps a dynamically selected sub-agent advisory and links it to its parent', () => {
    const result = RuntimeWorkSessionCompatibility.subAgentBinding({
      sessionId: 'session-1',
      runId: 'run-worker',
      parentRunId: 'run-orchestrator',
      agentId: 'researcher',
      objective: 'Collect bounded evidence.',
      provider: 'provider-a',
      model: 'model-a',
      createdAt: '2026-08-06T00:00:01.000Z',
    });

    expect(result.binding).toMatchObject({
      responsibilityClass: 'specialist',
      authorityMode: 'advisory',
      parentBindingId: 'binding:run-orchestrator',
    });
    expect(result.assignment).toMatchObject({
      parentAssignmentId: 'assignment:run-orchestrator',
      userRuntimeSelectionRef: 'runtime-selection:run-worker',
      narrowedFields: ['provider', 'model'],
    });
    expect(result.assignment.writeScope).toEqual([]);
  });
});
