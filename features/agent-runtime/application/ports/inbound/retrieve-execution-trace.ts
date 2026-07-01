import type { AgentExecutionTrace } from '../../../domain/trace/index.js';

export interface RetrieveExecutionTrace {
  byRunId(runId: string): AgentExecutionTrace | undefined;
}
