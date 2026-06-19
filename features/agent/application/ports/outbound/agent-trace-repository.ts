import type { AgentExecutionTrace, AgentTraceEvent } from '../../../domain/index.js';

export interface AgentTraceRepository {
  save(trace: AgentExecutionTrace): void;
  findByRunId(runId: string): AgentExecutionTrace | undefined;
  appendEvent(runId: string, event: AgentTraceEvent): void;
  markComplete(runId: string): void;
  delete(runId: string): void;
}
