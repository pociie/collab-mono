import {
  AgentTrace,
  type AgentExecutionTrace,
} from '../../domain/trace/index.js';
import type { AgentTraceRepository } from '../ports/outbound/agent-trace-repository.js';
import type {
  RecordExecutionTrace,
  RecordExecutionTraceInput,
  InitExecutionTraceInput,
} from '../ports/inbound/record-execution-trace.js';
import {
  type RuntimeClock,
  SystemRuntimeClock,
} from '../runtime-clock.js';

export interface ExecutionTraceStore {
  save(trace: AgentExecutionTrace): void;
  appendEvent(runId: string, event: RecordExecutionTraceInput['event']): void;
  markComplete(runId: string, completedAt: number): void;
}

export interface ExecutionTraceInitializationAssembly {
  assemble(input: InitExecutionTraceInput): AgentExecutionTrace;
}

export class DefaultExecutionTraceInitializationAssembler
implements ExecutionTraceInitializationAssembly {
  constructor(private readonly clock: RuntimeClock = new SystemRuntimeClock()) {}

  assemble(input: InitExecutionTraceInput): AgentExecutionTrace {
    return AgentTrace.start({
      runId: input.runId,
      startedAt: this.clock.nowMs(),
    }).snapshot();
  }
}

export class ExecutionTraceRecordingWriter {
  private readonly initializationAssembler: ExecutionTraceInitializationAssembly;
  private readonly clock: RuntimeClock;

  constructor(
    private readonly traceStore: ExecutionTraceStore,
    initializationAssembler?: ExecutionTraceInitializationAssembly,
    clock: RuntimeClock = new SystemRuntimeClock(),
  ) {
    this.clock = clock;
    this.initializationAssembler =
      initializationAssembler ?? new DefaultExecutionTraceInitializationAssembler(clock);
  }

  initialize(input: InitExecutionTraceInput): void {
    this.traceStore.save(this.initializationAssembler.assemble(input));
  }

  append(input: RecordExecutionTraceInput): void {
    this.traceStore.appendEvent(input.runId, input.event);
  }

  complete(runId: string): void {
    this.traceStore.markComplete(runId, this.clock.nowMs());
  }
}

export const createRecordExecutionTraceUseCase = (
  traceRepo: AgentTraceRepository,
  dependencies: {
    readonly initializationAssembler?: ExecutionTraceInitializationAssembly;
    readonly clock?: RuntimeClock;
  } = {},
): RecordExecutionTrace => {
  const writer = new ExecutionTraceRecordingWriter(
    traceRepo,
    dependencies.initializationAssembler,
    dependencies.clock,
  );
  return {
    init({ runId }: InitExecutionTraceInput): void {
      writer.initialize({ runId });
    },

    append(input: RecordExecutionTraceInput): void {
      writer.append(input);
    },

    complete(runId: string): void {
      writer.complete(runId);
    },
  };
};
