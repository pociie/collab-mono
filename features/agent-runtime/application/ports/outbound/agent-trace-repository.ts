import type { AgentExecutionTrace, AgentTraceEvent } from '../../../domain/trace/index.js';

export interface AgentTraceRepository {
  save(trace: AgentExecutionTrace): void;
  findByRunId(runId: string): AgentExecutionTrace | undefined;
  appendEvent(runId: string, event: AgentTraceEvent): void;
  markComplete(runId: string, completedAt: number): void;
  delete(runId: string): void;
}
