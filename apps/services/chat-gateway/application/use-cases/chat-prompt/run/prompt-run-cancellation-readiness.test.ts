import { describe, expect, it } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunCancellationReadiness,
} from './prompt-run-cancellation-readiness.js';

describe('PromptRunCancellationReadiness', () => {
  it('stops execution when any participating run is cancelled', () => {
    const readiness = PromptRunCancellationReadiness.from({
      store: {
        isCancelled: (run: OrchestratorRun | SubAgentRun | undefined) => run?.status === 'cancelled',
      } as never,
    });

    expect(readiness.isCancelled(
      { id: 'orch-1', status: 'running' } as OrchestratorRun,
      { id: 'sub-1', status: 'cancelled' } as SubAgentRun,
    )).toBe(true);
    expect(readiness.cancellationStep(
      { id: 'orch-1', status: 'running' } as OrchestratorRun,
      { id: 'sub-1', status: 'cancelled' } as SubAgentRun,
    )).toEqual({ kind: 'stop_execution' });
  });

  it('continues execution when no participating run is cancelled', () => {
    const readiness = PromptRunCancellationReadiness.from({
      store: {
        isCancelled: (run: OrchestratorRun | SubAgentRun | undefined) => run?.status === 'cancelled',
      } as never,
    });

    expect(readiness.isCancelled(
      { id: 'orch-1', status: 'running' } as OrchestratorRun,
      { id: 'sub-1', status: 'running' } as SubAgentRun,
    )).toBe(false);
    expect(readiness.cancellationStep(
      { id: 'orch-1', status: 'running' } as OrchestratorRun,
      { id: 'sub-1', status: 'running' } as SubAgentRun,
    )).toEqual({ kind: 'continue_execution' });
  });
});
