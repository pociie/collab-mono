import type {
  ContextEvidenceContinuationCommand,
  CoordinationOutcome,
} from '../outcome/coordination-outcome.js';
import type {
  CoordinationTraceProjection,
} from './coordination-execution-conclusion.js';

export type CoordinationTraceProjectionStep =
  | {
      readonly kind: 'emit';
      readonly trace: CoordinationTraceProjection;
    }
  | {
      readonly kind: 'skip';
      readonly reason: 'missing_run_id' | 'missing_continuation_command';
    };

export class CoordinationTraceProjectionPlan {
  private constructor(private readonly outcome: CoordinationOutcome) {}

  static from(outcome: CoordinationOutcome): CoordinationTraceProjectionPlan {
    return new CoordinationTraceProjectionPlan(outcome);
  }

  guardrailStep(runId: string | undefined): CoordinationTraceProjectionStep {
    if (!runId) {
      return {
        kind: 'skip',
        reason: 'missing_run_id',
      };
    }
    return {
      kind: 'emit',
      trace: {
        runId,
        runKind: 'sub_agent',
        type: 'guardrail',
        status: this.outcome.traceStatus(),
        summary: this.outcome.traceSummary(),
        detail: this.outcome.traceDetail(),
      },
    };
  }

  guardrail(runId: string | undefined): CoordinationTraceProjection | undefined {
    const step = this.guardrailStep(runId);
    return step.kind === 'emit' ? step.trace : undefined;
  }

  continuationStep(command: ContextEvidenceContinuationCommand | undefined): CoordinationTraceProjectionStep {
    if (!command) {
      return {
        kind: 'skip',
        reason: 'missing_continuation_command',
      };
    }
    return {
      kind: 'emit',
      trace: {
        runId: command.subAgentRunId,
        runKind: 'sub_agent',
        type: 'continuation_loaded',
        status: 'success',
        summary: `Coordination response loaded as continuation evidence: ${command.coordinationId}`,
        detail: this.outcome.continuationTraceDetail(command),
      },
    };
  }

  continuation(command: ContextEvidenceContinuationCommand | undefined): CoordinationTraceProjection | undefined {
    const step = this.continuationStep(command);
    return step.kind === 'emit' ? step.trace : undefined;
  }
}
