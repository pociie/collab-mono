import type {
  EvaluateA2AReviewerLifecycle,
  EvaluateA2AReviewerLifecycleInput,
  EvaluateA2AReviewerLifecycleReport,
} from '../ports/inbound/evaluate-a2a-reviewer-lifecycle.js';
import {
  A2AReviewerLifecyclePolicy,
  type A2AReviewerLifecyclePlan,
} from '../../domain/runtime-collaboration/index.js';

export interface A2AReviewerLifecycleReportAssembly {
  assemble(input: {
    readonly plan: A2AReviewerLifecyclePlan;
  }): EvaluateA2AReviewerLifecycleReport;
}

export class DefaultA2AReviewerLifecycleReportAssembler
implements A2AReviewerLifecycleReportAssembly {
  assemble(input: {
    readonly plan: A2AReviewerLifecyclePlan;
  }): EvaluateA2AReviewerLifecycleReport {
    return input.plan.toSnapshot();
  }
}

export class A2AReviewerLifecycleEvaluationRunner {
  constructor(
    private readonly policy: A2AReviewerLifecyclePolicy,
    private readonly reportAssembler: A2AReviewerLifecycleReportAssembly =
      new DefaultA2AReviewerLifecycleReportAssembler(),
  ) {}

  evaluate(input: EvaluateA2AReviewerLifecycleInput): EvaluateA2AReviewerLifecycleReport {
    return this.reportAssembler.assemble({
      plan: this.policy.evaluate(input),
    });
  }
}

export function createEvaluateA2AReviewerLifecycleUseCase(deps: {
  readonly policy?: A2AReviewerLifecyclePolicy;
  readonly reportAssembler?: A2AReviewerLifecycleReportAssembly;
} = {}): EvaluateA2AReviewerLifecycle {
  const runner = new A2AReviewerLifecycleEvaluationRunner(
    deps.policy ?? new A2AReviewerLifecyclePolicy(),
    deps.reportAssembler,
  );

  return {
    conduct(input: EvaluateA2AReviewerLifecycleInput): EvaluateA2AReviewerLifecycleReport {
      return runner.evaluate(input);
    },
  };
}
