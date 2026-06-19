import type { AgentExecutionTrace } from '../../domain/index.js';
import type { AgentTraceRepository } from '../ports/outbound/agent-trace-repository.js';
import type { RetrieveExecutionTrace } from '../ports/inbound/retrieve-execution-trace.js';

export const createRetrieveExecutionTraceUseCase = (
  traceRepo: AgentTraceRepository,
): RetrieveExecutionTrace => ({
  byRunId(runId: string): AgentExecutionTrace | undefined {
    return traceRepo.findByRunId(runId);
  },
});
