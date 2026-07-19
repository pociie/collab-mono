import type {
  A2AReviewerLifecyclePlanSnapshot,
  A2AReviewerLifecyclePolicyInput,
} from '../../../domain/runtime-collaboration/index.js';

export type EvaluateA2AReviewerLifecycleInput = A2AReviewerLifecyclePolicyInput;

export type EvaluateA2AReviewerLifecycleReport = A2AReviewerLifecyclePlanSnapshot;

export interface EvaluateA2AReviewerLifecycle {
  conduct(input: EvaluateA2AReviewerLifecycleInput): EvaluateA2AReviewerLifecycleReport;
}
