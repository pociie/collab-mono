import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import { PromptRunTransitionRecording } from './prompt-run-transition-recording.js';

const client = { emit() {} };

function subAgent(overrides: Partial<SubAgentRun> = {}): SubAgentRun {
  return {
    id: 'sub-1',
    orchestratorRunId: 'orch-1',
    label: 'Worker',
    purpose: '작업',
    instruction: '작업해줘',
    status: 'running',
    contextRefs: [],
    createdAt: 1,
    ...overrides,
  };
}

function orchestrator(overrides: Partial<OrchestratorRun> = {}): OrchestratorRun {
  return {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: '작업해줘',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: ['sub-1'],
    createdAt: 1,
    ...overrides,
  };
}

function recording(input?: {
  readonly orchestratorRun?: OrchestratorRun;
  readonly traces?: RunTraceEvent[];
  readonly terminalNotifier?: { notify: ReturnType<typeof vi.fn> };
}) {
  const store = {
    saveSubAgentRun: vi.fn(),
    saveOrchestratorRun: vi.fn(),
    getOrchestratorRun: vi.fn(() => input?.orchestratorRun),
    tracesFor: vi.fn(() => input?.traces ?? []),
    latestTrace: vi.fn((_runId: string, type: RunTraceEvent['type']) =>
      (input?.traces ?? []).find(trace => trace.type === type),
    ),
  };
  const publisher = {
    subAgentRunUpdated: vi.fn(),
    orchestratorRunUpdated: vi.fn(),
  };
  const persistence = {
    updateRunStatus: vi.fn(),
    appendRunOutput: vi.fn(),
    appendAssistantMessage: vi.fn(),
  };
  const qualityObserver = {
    recordSubAgentObservation: vi.fn(),
    recordOrchestratorObservation: vi.fn(),
  };

  return {
    store,
    publisher,
    persistence,
    qualityObserver,
    service: PromptRunTransitionRecording.from({
      store: store as never,
      publisher: publisher as never,
      persistence: persistence as never,
      qualityObserver: qualityObserver as never,
      terminalNotifier: input?.terminalNotifier,
    }),
  };
}

describe('PromptRunTransitionRecording', () => {
  it('persists, observes, and publishes completed sub-agent transitions', () => {
    const trace = {
      id: 'trace-1',
      runId: 'sub-1',
      runKind: 'sub_agent',
      ts: 1,
      type: 'confidence',
      status: 'success',
      summary: 'confidence',
    } satisfies RunTraceEvent;
    const setup = recording({ traces: [trace] });
    const run = subAgent();

    const next = setup.service.updateSubAgent(client, run, {
      status: 'completed',
      completedAt: 10,
      output: {
        kind: 'text',
        summary: '완료',
      },
    });

    expect(next).toMatchObject({ id: 'sub-1', status: 'completed' });
    expect(setup.store.saveSubAgentRun).toHaveBeenCalledWith(next);
    expect(setup.persistence.updateRunStatus).toHaveBeenCalledWith('sub-1', 'completed');
    expect(setup.qualityObserver.recordSubAgentObservation).toHaveBeenCalledWith(
      expect.objectContaining({
        run: next,
        status: 'completed',
        traces: [trace],
        latestConfidenceTrace: trace,
      }),
    );
    expect(setup.publisher.subAgentRunUpdated).toHaveBeenCalledWith(client, next);
  });

  it('uses the latest stored orchestrator snapshot before applying a transition', () => {
    const stored = orchestrator({ subAgentRunIds: ['sub-1', 'sub-2'] });
    const setup = recording({ orchestratorRun: stored });

    const next = setup.service.updateOrchestrator(client, orchestrator(), {
      status: 'completed',
      completedAt: 20,
      finalAnswer: '완료',
    });

    expect(next.subAgentRunIds).toEqual(['sub-1', 'sub-2']);
    expect(setup.store.saveOrchestratorRun).toHaveBeenCalledWith(next);
    expect(setup.persistence.updateRunStatus).toHaveBeenCalledWith('orch-1', 'completed');
    expect(setup.publisher.orchestratorRunUpdated).toHaveBeenCalledWith(client, next);
  });

  it.each(['completed', 'failed', 'cancelled'] as const)(
    'notifies the private lifetime owner after a %s orchestrator transition chain',
    status => {
      const terminalNotifier = { notify: vi.fn() };
      const setup = recording({ terminalNotifier });

      const next = setup.service.updateOrchestrator(client, orchestrator(), {
        status,
        completedAt: 20,
      });

      expect(terminalNotifier.notify).toHaveBeenCalledWith({
        orchestratorRunId: next.id,
        status,
      });
      expect(setup.store.saveOrchestratorRun.mock.invocationCallOrder[0]).toBeLessThan(
        terminalNotifier.notify.mock.invocationCallOrder[0]!,
      );
      expect(setup.publisher.orchestratorRunUpdated.mock.invocationCallOrder[0]).toBeLessThan(
        terminalNotifier.notify.mock.invocationCallOrder[0]!,
      );
    },
  );

  it('does not notify for a nonterminal orchestrator transition', () => {
    const terminalNotifier = { notify: vi.fn() };
    const setup = recording({ terminalNotifier });

    setup.service.updateOrchestrator(client, orchestrator({ status: 'queued' }), {
      status: 'running',
      startedAt: 10,
    });

    expect(terminalNotifier.notify).not.toHaveBeenCalled();
  });

  it('does not notify when the orchestrator save fails', () => {
    const saveFailure = new Error('save failed');
    const terminalNotifier = { notify: vi.fn() };
    const setup = recording({ terminalNotifier });
    setup.store.saveOrchestratorRun.mockImplementationOnce(() => {
      throw saveFailure;
    });

    expect(() =>
      setup.service.updateOrchestrator(client, orchestrator(), {
        status: 'completed',
      }),
    ).toThrow(saveFailure);
    expect(terminalNotifier.notify).not.toHaveBeenCalled();
  });

  it.each([
    ['status persistence', 'updateRunStatus'],
    ['assistant persistence', 'appendAssistantMessage'],
    ['quality observation', 'recordOrchestratorObservation'],
    ['publication', 'orchestratorRunUpdated'],
  ] as const)('notifies after a successful save when %s throws', (_label, portMethod) => {
    const chainFailure = new Error(`${portMethod} failed`);
    const terminalNotifier = { notify: vi.fn() };
    const setup = recording({ terminalNotifier });
    const owner =
      portMethod === 'recordOrchestratorObservation'
        ? setup.qualityObserver
        : portMethod === 'orchestratorRunUpdated'
          ? setup.publisher
          : setup.persistence;
    owner[portMethod].mockImplementationOnce(() => {
      throw chainFailure;
    });

    expect(() =>
      setup.service.updateOrchestrator(client, orchestrator(), {
        status: 'failed',
      }),
    ).toThrow(chainFailure);
    expect(terminalNotifier.notify).toHaveBeenCalledWith({
      orchestratorRunId: 'orch-1',
      status: 'failed',
    });
  });

  it('swallows notifier failure and preserves the successful return', () => {
    const terminalNotifier = {
      notify: vi.fn(() => {
        throw new Error('private notifier failed');
      }),
    };
    const setup = recording({ terminalNotifier });

    const next = setup.service.updateOrchestrator(client, orchestrator(), {
      status: 'completed',
    });

    expect(next).toMatchObject({ id: 'orch-1', status: 'completed' });
  });

  it('preserves the existing chain failure when the notifier also throws', () => {
    const chainFailure = new Error('publisher failed');
    const terminalNotifier = {
      notify: vi.fn(() => {
        throw new Error('private notifier failed');
      }),
    };
    const setup = recording({ terminalNotifier });
    setup.publisher.orchestratorRunUpdated.mockImplementationOnce(() => {
      throw chainFailure;
    });

    expect(() =>
      setup.service.updateOrchestrator(client, orchestrator(), {
        status: 'cancelled',
      }),
    ).toThrow(chainFailure);
    expect(terminalNotifier.notify).toHaveBeenCalledOnce();
  });
});
