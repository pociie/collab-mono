import { createTrace, appendTraceEvent, completeTrace } from '../../domain/index.js';
import type { AgentTraceRepository } from '../ports/outbound/agent-trace-repository.js';
import type {
  RecordExecutionTrace,
  RecordExecutionTraceInput,
  InitExecutionTraceInput,
} from '../ports/inbound/record-execution-trace.js';

export const createRecordExecutionTraceUseCase = (
  traceRepo: AgentTraceRepository,
): RecordExecutionTrace => ({
  init({ runId }: InitExecutionTraceInput): void {
    traceRepo.save(createTrace(runId));
  },

  append({ runId, event }: RecordExecutionTraceInput): void {
    traceRepo.appendEvent(runId, event);
  },

  complete(runId: string): void {
    traceRepo.markComplete(runId);
  },
});
