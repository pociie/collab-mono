import { describe, expect, it, vi } from 'vitest';
import type { OrchestratorRun } from '../../../../domain/prompt-run/index.js';
import { RunRegistryRecorders } from './run-registry-recorders.js';

const client = { emit() {} };

function orchestrator(): OrchestratorRun {
  return {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: '작업해줘',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: [],
    createdAt: 1,
  };
}

describe('RunRegistryRecorders', () => {
  it('forwards its private terminal notifier to transition recording', () => {
    const terminalNotifier = { notify: vi.fn() };
    const recorders = RunRegistryRecorders.from({
      store: {
        getOrchestratorRun: vi.fn(),
        saveOrchestratorRun: vi.fn(),
        tracesFor: vi.fn(() => []),
        latestTrace: vi.fn(),
      } as never,
      publisher: {
        orchestratorRunUpdated: vi.fn(),
      } as never,
      persistence: {
        updateRunStatus: vi.fn(),
        appendAssistantMessage: vi.fn(),
      } as never,
      qualityObserver: {
        recordOrchestratorObservation: vi.fn(),
      } as never,
      terminalNotifier,
    });

    recorders.updateOrchestratorRun(client, orchestrator(), {
      status: 'completed',
      completedAt: 10,
    });

    expect(terminalNotifier.notify).toHaveBeenCalledWith({
      orchestratorRunId: 'orch-1',
      status: 'completed',
    });
  });
});
