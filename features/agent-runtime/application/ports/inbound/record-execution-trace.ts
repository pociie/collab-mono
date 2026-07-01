import type { AgentTraceEvent } from '../../../domain/trace/index.js';

export interface RecordExecutionTraceInput {
  runId: string;
  event: AgentTraceEvent;
}

export interface InitExecutionTraceInput {
  runId: string;
}

export interface RecordExecutionTrace {
  init(input: InitExecutionTraceInput): void;
  append(input: RecordExecutionTraceInput): void;
  complete(runId: string): void;
}
