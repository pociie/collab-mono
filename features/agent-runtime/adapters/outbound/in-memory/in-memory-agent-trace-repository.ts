import {
  AgentTrace,
  cloneAgentExecutionTrace,
} from '../../../domain/trace/agent-trace.js';
import type { AgentExecutionTrace, AgentTraceEvent } from '../../../domain/trace/agent-trace.js';
import type { AgentTraceRepository } from '../../../application/ports/outbound/agent-trace-repository.js';

export class InMemoryAgentTraceRepository implements AgentTraceRepository {
  private readonly store = new Map<string, AgentExecutionTrace>();

  save(trace: AgentExecutionTrace): void {
    this.store.set(trace.runId, cloneAgentExecutionTrace(trace));
  }

  findByRunId(runId: string): AgentExecutionTrace | undefined {
    const trace = this.store.get(runId);
    if (!trace) return undefined;
    return cloneAgentExecutionTrace(trace);
  }

  appendEvent(runId: string, event: AgentTraceEvent): void {
    const current = this.store.get(runId);
    if (!current) return;
    const trace = AgentTrace.rehydrate(current);
    trace.recordEvent(event);
    this.store.set(runId, trace.snapshot());
  }

  markComplete(runId: string, completedAt: number): void {
    const current = this.store.get(runId);
    if (!current) return;
    const trace = AgentTrace.rehydrate(current);
    trace.complete({ completedAt });
    this.store.set(runId, trace.snapshot());
  }

  delete(runId: string): void {
    this.store.delete(runId);
  }
}
