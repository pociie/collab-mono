import type {
  CoordinationOutcome,
} from '../outcome/coordination-outcome.js';
import type {
  CoordinationExecutionConclusion,
  CoordinationTraceProjection,
} from './coordination-execution-conclusion.js';
import {
  CoordinationTraceProjectionPlan,
  type CoordinationTraceProjectionStep,
} from './coordination-trace-projection.js';

export type {
  CoordinationExecutionConclusion,
  CoordinationExecutionConclusionKind,
  CoordinationOrchestratorCompletion,
  CoordinationReplyProjection,
  CoordinationRunCancellation,
  CoordinationRunCompletion,
  CoordinationRunOutput,
  CoordinationTraceProjection,
} from './coordination-execution-conclusion.js';

export interface CoordinationResolutionInput {
  readonly primaryRunId?: string;
  readonly subAgentRunIds: readonly string[];
}

export class CoordinationResolution {
  private constructor(private readonly outcome: CoordinationOutcome) {}

  static from(outcome: CoordinationOutcome): CoordinationResolution {
    return new CoordinationResolution(outcome);
  }

  concludeForExecution(input: CoordinationResolutionInput): CoordinationExecutionConclusion {
    const action = this.outcome.decisionAction();
    const trace = CoordinationTraceProjectionPlan.from(this.outcome);
    const guardrailTraceStep = trace.guardrailStep(input.primaryRunId);

    if (action === 'promote_to_approval') {
      return {
        kind: 'approval_gate_preserved',
        ...this.guardrailTraceField(guardrailTraceStep),
        subAgentCancellations: [],
      };
    }

    if (action === 'reject_and_cancel') {
      return this.cancelExecution(input, guardrailTraceStep);
    }

    if (action === 'request_context') {
      return this.requestContextContinuation(input, guardrailTraceStep);
    }

    if (action === 'apply_scope_change') {
      return this.acceptScopeChange(input, guardrailTraceStep);
    }

    return this.authorizeResume(input, guardrailTraceStep);
  }

  private cancelExecution(
    input: CoordinationResolutionInput,
    guardrailTraceStep: CoordinationTraceProjectionStep,
  ): CoordinationExecutionConclusion {
    const finalAnswer = this.outcome.finalAnswer();
    return {
      kind: 'execution_cancelled',
      ...this.guardrailTraceField(guardrailTraceStep),
      orchestratorCancellation: {
        runId: this.outcome.orchestratorRunId(),
        finalAnswer,
      },
      subAgentCancellations: input.subAgentRunIds.map(runId => ({
        runId,
        output: { kind: 'error', summary: finalAnswer },
      })),
      reply: {
        kind: 'error',
        message: finalAnswer,
        requestRef: this.outcome.requestRef('조정 결과'),
      },
    };
  }

  private requestContextContinuation(
    input: CoordinationResolutionInput,
    guardrailTraceStep: CoordinationTraceProjectionStep,
  ): CoordinationExecutionConclusion {
    const finalAnswer = this.outcome.finalAnswer();
    const continuationCommand = input.primaryRunId
      ? this.outcome.continuationCommand({ primaryRunId: input.primaryRunId })
      : undefined;
    const continuationTraceStep = CoordinationTraceProjectionPlan.from(this.outcome)
      .continuationStep(continuationCommand);
    return {
      kind: 'context_continuation_requested',
      ...this.guardrailTraceField(guardrailTraceStep),
      continuationCommand,
      ...this.continuationTraceField(continuationTraceStep),
      primaryRunCompletion: input.primaryRunId
        ? {
            runId: input.primaryRunId,
            output: this.outcome.primaryRunOutput(
              continuationCommand ? { continuationCommand } : undefined,
            ),
          }
        : undefined,
      orchestratorCompletion: {
        runId: this.outcome.orchestratorRunId(),
        finalAnswer,
      },
      subAgentCancellations: [],
      reply: {
        kind: 'completed',
        content: finalAnswer,
        requestRef: this.outcome.requestRef('추가 컨텍스트 요청'),
      },
    };
  }

  private acceptScopeChange(
    input: CoordinationResolutionInput,
    guardrailTraceStep: CoordinationTraceProjectionStep,
  ): CoordinationExecutionConclusion {
    const finalAnswer = this.outcome.finalAnswer();
    return {
      kind: 'scope_change_accepted',
      ...this.guardrailTraceField(guardrailTraceStep),
      primaryRunCompletion: input.primaryRunId
        ? {
            runId: input.primaryRunId,
            output: this.outcome.primaryRunOutput(),
          }
        : undefined,
      subAgentCancellations: [],
      reply: {
        kind: 'completed',
        content: finalAnswer,
        requestRef: this.outcome.requestRef('범위 조정 결과'),
      },
    };
  }

  private authorizeResume(
    input: CoordinationResolutionInput,
    guardrailTraceStep: CoordinationTraceProjectionStep,
  ): CoordinationExecutionConclusion {
    return {
      kind: 'resume_authorized',
      ...this.guardrailTraceField(guardrailTraceStep),
      primaryRunCompletion: input.primaryRunId
        ? {
            runId: input.primaryRunId,
            output: this.outcome.primaryRunOutput(),
          }
        : undefined,
      subAgentCancellations: [],
    };
  }

  private guardrailTraceField(
    step: CoordinationTraceProjectionStep,
  ): { readonly guardrailTrace?: CoordinationTraceProjection } {
    return step.kind === 'emit' ? { guardrailTrace: step.trace } : {};
  }

  private continuationTraceField(
    step: CoordinationTraceProjectionStep,
  ): { readonly continuationTrace?: CoordinationTraceProjection } {
    return step.kind === 'emit' ? { continuationTrace: step.trace } : {};
  }

}
