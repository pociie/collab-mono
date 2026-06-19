import type { AgentExecutionTrace } from '../../../domain/index.js';

export interface RetrieveExecutionTrace {
  byRunId(runId: string): AgentExecutionTrace | undefined;
}
