import { describe, expect, it } from 'vitest';
import {
  PromptRunCancellationRequest,
} from './prompt-run-cancellation-request.js';

describe('PromptRunCancellationRequest', () => {
  it('describes requests without a run id as missing', () => {
    const request = PromptRunCancellationRequest.from({});

    expect(request.step()).toEqual({ kind: 'missing_run_id' });
    expect(request.requestedRunId()).toBeUndefined();
  });

  it('describes requests with a run id as requested', () => {
    const request = PromptRunCancellationRequest.from({ runId: 'run-1' });

    expect(request.step()).toEqual({
      kind: 'requested',
      runId: 'run-1',
    });
    expect(request.requestedRunId()).toBe('run-1');
  });

  it('describes unknown targets without exposing registry checks to callers', () => {
    const request = PromptRunCancellationRequest.from({ runId: 'run-1' });

    expect(request.target({})).toEqual({
      kind: 'unknown_run',
      runId: 'run-1',
    });
    expect(request.cancellationTarget({})).toBeUndefined();
  });

  it('describes targeted cancellations with the matching runs', () => {
    const orchestratorRun = { id: 'orch-1' };
    const subAgentRun = { id: 'sub-1' };
    const request = PromptRunCancellationRequest.from({ runId: 'orch-1' });

    expect(request.target({ orchestratorRun, subAgentRun })).toEqual({
      kind: 'targeted',
      runId: 'orch-1',
      orchestratorRun,
      subAgentRun,
    });
    expect(request.cancellationTarget({ orchestratorRun, subAgentRun })).toEqual({
      runId: 'orch-1',
      orchestratorRun,
      subAgentRun,
    });
  });
});
