import { describe, expect, it } from 'vitest';
import { createRetrieveExecutionTraceUseCase } from '../application/use-cases/retrieve-execution-trace-use-case.js';
import type { AgentTraceRepository } from '../application/ports/outbound/agent-trace-repository.js';
import { createTrace, type AgentExecutionTrace, type AgentTraceEvent } from '../domain/trace/index.js';

describe('createRetrieveExecutionTraceUseCase', () => {
  it('reads an execution trace by run id through the trace repository', () => {
    const trace = createTrace('run-1');
    const repository: AgentTraceRepository = {
      save: () => {},
      findByRunId: runId => (runId === 'run-1' ? trace : undefined),
      appendEvent: () => {},
      markComplete: () => {},
      delete: () => {},
    };

    expect(createRetrieveExecutionTraceUseCase(repository).byRunId('run-1')).toEqual(trace);
    expect(createRetrieveExecutionTraceUseCase(repository).byRunId('missing')).toBeUndefined();
  });

  it('keeps the read port independent from trace mutation operations', () => {
    const saved: AgentExecutionTrace[] = [];
    const appended: AgentTraceEvent[] = [];
    const repository: AgentTraceRepository = {
      save: trace => saved.push(trace),
      findByRunId: () => undefined,
      appendEvent: (_runId, event) => appended.push(event),
      markComplete: () => {},
      delete: () => {},
    };

    createRetrieveExecutionTraceUseCase(repository).byRunId('run-1');

    expect(saved).toEqual([]);
    expect(appended).toEqual([]);
  });
});
