import { appendTraceEvent, completeTrace } from '../../../domain/index.js';
import type { AgentExecutionTrace, AgentTraceEvent } from '../../../domain/index.js';
import type { AgentTraceRepository } from '../../../application/ports/outbound/agent-trace-repository.js';

export class InMemoryAgentTraceRepository implements AgentTraceRepository {
  private readonly store = new Map<string, AgentExecutionTrace>();

  save(trace: AgentExecutionTrace): void {
    this.store.set(trace.runId, trace);
  }

  findByRunId(runId: string): AgentExecutionTrace | undefined {
    return this.store.get(runId);
  }

  appendEvent(runId: string, event: AgentTraceEvent): void {
    const current = this.store.get(runId);
    if (!current) return;
    this.store.set(runId, appendTraceEvent(current, event));
  }

  markComplete(runId: string): void {
    const current = this.store.get(runId);
    if (!current) return;
    this.store.set(runId, completeTrace(current));
  }

  delete(runId: string): void {
    this.store.delete(runId);
  }
}
