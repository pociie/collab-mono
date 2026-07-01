import type { AgentExecutionTrace } from '../../domain/trace/index.js';
import type { AgentTraceRepository } from '../ports/outbound/agent-trace-repository.js';
import type { RetrieveExecutionTrace } from '../ports/inbound/retrieve-execution-trace.js';

export interface AgentExecutionTraceSource {
  findByRunId(runId: string): AgentExecutionTrace | undefined;
}

export class AgentExecutionTraceReader {
  constructor(private readonly traceSource: AgentExecutionTraceSource) {}

  byRunId(runId: string): AgentExecutionTrace | undefined {
    return this.traceSource.findByRunId(runId);
  }
}

export const createRetrieveExecutionTraceUseCase = (
  traceRepo: AgentTraceRepository,
): RetrieveExecutionTrace => {
  const reader = new AgentExecutionTraceReader(traceRepo);

  return {
    byRunId(runId: string): AgentExecutionTrace | undefined {
      return reader.byRunId(runId);
    },
  };
};
