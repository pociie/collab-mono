import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../ports/client/chat-client-port.js';
import {
  RunRegistryConsensusTraceEmission,
} from './run-registry-consensus-trace-emission.js';

const client: ChatRunClientPort = { emit() {} };

const orchestratorRun = {
  id: 'orch-1',
  requestRefId: 'request-1',
  userInstruction: '작업해줘',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1000,
} as OrchestratorRun;

const storedOrchestratorRun = {
  ...orchestratorRun,
  finalAnswer: 'stored',
} as OrchestratorRun;

const subAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Reviewer',
  purpose: 'review',
  instruction: '검토해줘',
  status: 'completed',
  contextRefs: [],
  createdAt: 1000,
} as SubAgentRun;

describe('RunRegistryConsensusTraceEmission', () => {
  it('records consensus trace from the latest stored orchestrator run', () => {
    const trace = {
      runId: 'orch-1',
      runKind: 'orchestrator' as const,
      type: 'consensus' as const,
      status: 'success' as const,
      summary: 'Consensus ready',
    };
    const recordedTrace = {
      ...trace,
      id: 'trace-1',
      ts: 2000,
    } as RunTraceEvent;
    const consensusTraceFor = vi.fn(() => trace);
    const record = vi.fn(() => recordedTrace);
    const emission = RunRegistryConsensusTraceEmission.from({
      store: {
        getOrchestratorRun: () => storedOrchestratorRun,
        consensusOutputsFor: () => [subAgentRun],
      } as never,
      qualityObserver: {
        consensusTraceFor,
      } as never,
      traceRecorder: {
        record,
      },
    });

    const emitted = emission.emit(client, orchestratorRun);

    expect(emitted.trace()).toBe(recordedTrace);
    expect(emitted.hasTrace()).toBe(true);
    expect(emitted.step()).toEqual({
      kind: 'emitted',
      trace: recordedTrace,
    });
    expect(consensusTraceFor).toHaveBeenCalledWith({
      orchestratorRun: storedOrchestratorRun,
      subAgentRuns: [subAgentRun],
    });
    expect(record).toHaveBeenCalledWith(client, trace);
  });

  it('returns none when quality observation has no consensus trace', () => {
    const record = vi.fn();
    const emission = RunRegistryConsensusTraceEmission.from({
      store: {
        getOrchestratorRun: () => undefined,
        consensusOutputsFor: () => [subAgentRun],
      } as never,
      qualityObserver: {
        consensusTraceFor: () => undefined,
      } as never,
      traceRecorder: {
        record,
      },
    });

    const emitted = emission.emit(client, orchestratorRun);

    expect(emitted.trace()).toBeUndefined();
    expect(emitted.hasTrace()).toBe(false);
    expect(emitted.step()).toEqual({ kind: 'none' });
    expect(record).not.toHaveBeenCalled();
  });
});
