import { describe, expect, it, vi } from 'vitest';
import type { OrchestratorRun, SubAgentRun } from '../../../domain/prompt-run/index.js';
import type {
  ChatSessionRecallStore,
  SessionPersistence,
} from '../../../application/ports/outbound/session/session-persistence.js';
import { RunSessionPersistenceService } from './run-session-persistence.service.js';

function persistence(): {
  readonly persist: SessionPersistence;
  readonly store: ChatSessionRecallStore;
} {
  const store: ChatSessionRecallStore = {
    ensureSession: vi.fn(async () => {}),
    appendMessage: vi.fn(async () => {}),
    appendRun: vi.fn(async () => {}),
    appendRunOutput: vi.fn(async () => {}),
    updateRunStatus: vi.fn(async () => {}),
    appendTrace: vi.fn(async () => {}),
    appendManifest: vi.fn(async () => {}),
    appendComposition: vi.fn(async () => {}),
    appendAgentBinding: vi.fn(async () => {}),
    appendAssignment: vi.fn(async () => {}),
    updateAssignmentStatus: vi.fn(async () => {}),
    appendOwnershipClaim: vi.fn(async () => {}),
    appendDecision: vi.fn(async () => {}),
    appendSessionEvent: vi.fn(async () => {}),
    updateSessionState: vi.fn(async () => {}),
    search: vi.fn(async () => []),
    getRunRecall: vi.fn(async () => null),
  };
  return {
    store,
    persist: {
      store,
      sessionId: 'work-session-1',
      workspacePath: '/workspace/project',
    },
  };
}

describe('RunSessionPersistenceService agent assignments', () => {
  it('projects the current orchestrator/sub-agent topology into restrictive bindings', () => {
    const service = new RunSessionPersistenceService();
    const { persist, store } = persistence();
    const orchestrator: OrchestratorRun = {
      id: 'run-root',
      requestRefId: 'request-1',
      userInstruction: 'Coordinate this task.',
      status: 'running',
      contextRefs: [],
      subAgentRunIds: [],
      createdAt: Date.parse('2026-08-06T00:00:00.000Z'),
    };
    const subAgent: SubAgentRun = {
      id: 'run-worker',
      orchestratorRunId: orchestrator.id,
      label: 'researcher',
      purpose: 'research',
      instruction: 'Collect bounded evidence.',
      status: 'running',
      contextRefs: [],
      providerId: 'provider-a',
      model: 'model-a',
      createdAt: Date.parse('2026-08-06T00:00:01.000Z'),
    };

    service.attachOrchestratorRun(orchestrator, orchestrator.userInstruction, persist);
    service.attachSubAgentRun(subAgent, orchestrator.id);

    expect(store.appendComposition).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: 'work-session-1',
        coordinatorMode: 'coordination_only',
      }),
    );
    expect(store.appendAgentBinding).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        responsibilityClass: 'orchestrator',
        authorityMode: 'coordination_only',
      }),
    );
    expect(store.appendAgentBinding).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        responsibilityClass: 'specialist',
        authorityMode: 'advisory',
        parentBindingId: 'binding:run-root',
      }),
    );
    expect(store.appendAssignment).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        assignmentId: 'assignment:run-worker',
        parentAssignmentId: 'assignment:run-root',
        writeScope: [],
      }),
    );

    service.updateRunStatus(orchestrator.id, 'waiting_approval');
    expect(store.updateSessionState).toHaveBeenCalledWith(
      'work-session-1',
      'paused',
      expect.any(String),
    );
  });
});
