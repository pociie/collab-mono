import { describe, expect, it } from 'vitest';
import { AgentTrace } from '../../../domain/trace/agent-trace.js';
import { InMemoryAgentTraceRepository } from './in-memory-agent-trace-repository.js';

describe('InMemoryAgentTraceRepository', () => {
  it('ignores events for unknown runs and preserves a completed trace by value', () => {
    const repository = new InMemoryAgentTraceRepository();
    const event = {
      kind: 'agent_message' as const,
      agentId: 'worker-1',
      content: 'completed the assigned slice',
      ts: 2,
    };

    expect(repository.findByRunId('missing')).toBeUndefined();
    repository.appendEvent('missing', event);
    repository.markComplete('missing', 3);

    const trace = AgentTrace.start({ runId: 'run-1', startedAt: 1 }).snapshot();
    repository.save(trace);
    repository.appendEvent('run-1', event);
    repository.markComplete('run-1', 3);

    const completed = repository.findByRunId('run-1');
    expect(completed).toEqual({
      runId: 'run-1',
      events: [event],
      isStreaming: false,
      startedAt: 1,
      completedAt: 3,
    });

    expect(repository.findByRunId('run-1')).not.toBe(completed);
    expect(repository.findByRunId('run-1')?.events).not.toBe(completed?.events);

    repository.delete('run-1');
    expect(repository.findByRunId('run-1')).toBeUndefined();
  });
});
