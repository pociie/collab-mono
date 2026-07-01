// Evaluate Context Sufficiency use-case — context sufficiency review 협력 실행.
//
// 설계 문서: resources/plan/context-engineering-sufficiency.md

import type {
  EvaluateContextSufficiency,
  EvaluateContextSufficiencyInput,
} from '../ports/inbound/evaluate-context-sufficiency.js';
import type { ContextReviewer, ContextSufficiencyVerdict } from '../ports/outbound/context-reviewer.js';
import {
  ContextSufficiencyReview,
  type ContextSufficiencyReviewPlan,
} from '../../domain/context-package/index.js';

export interface ContextSufficiencyReviewPlanAssembly {
  assemble(input: EvaluateContextSufficiencyInput): ContextSufficiencyReviewPlan;
}

export class DefaultContextSufficiencyReviewPlanAssembler
implements ContextSufficiencyReviewPlanAssembly {
  assemble(input: EvaluateContextSufficiencyInput): ContextSufficiencyReviewPlan {
    return ContextSufficiencyReview.from(input).reviewPlan();
  }
}

export class ContextSufficiencyReviewRunner {
  constructor(private readonly reviewer: ContextReviewer) {}

  async run(plan: ContextSufficiencyReviewPlan): Promise<ContextSufficiencyVerdict> {
    return plan.selectPath<Promise<ContextSufficiencyVerdict>>({
      reviewSkipped: async verdict => verdict,
      reviewerRequired: async request => plan.reviewedVerdict(await this.reviewer.review(request)),
    });
  }
}

export interface EvaluateContextSufficiencyUseCaseDependencies {
  readonly planAssembler?: ContextSufficiencyReviewPlanAssembly;
}

export function createEvaluateContextSufficiencyUseCase(
  reviewer: ContextReviewer,
  dependencies: EvaluateContextSufficiencyUseCaseDependencies = {},
): EvaluateContextSufficiency {
  const runner = new ContextSufficiencyReviewRunner(reviewer);
  const planAssembler =
    dependencies.planAssembler ?? new DefaultContextSufficiencyReviewPlanAssembler();
  return {
    async conduct(input: EvaluateContextSufficiencyInput): Promise<ContextSufficiencyVerdict> {
      return runner.run(planAssembler.assemble(input));
    },
  };
}
