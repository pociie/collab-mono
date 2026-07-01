// Outbound port — Context Sufficiency Reviewer (LLM).
//
// context가 작업에 충분했는지 모델이 평가한다. 실제 모델 호출은 gateway 어댑터가 구현하고,
// 호출 여부(게이팅)·매핑은 context package 도메인 협력이 결정한다(상위 문서 §8).

import type {
  ContextSufficiencyReviewerRequest,
  ContextSufficiencyReviewerVerdict,
  ContextSufficiencyVerdict,
} from '../../../domain/context-package/index.js';

export type ContextReviewLoadedItem = ContextSufficiencyReviewerRequest['loadedContext'][number];

export type ContextReviewInput = ContextSufficiencyReviewerRequest;

export type { ContextSufficiencyVerdict };

export interface ContextReviewer {
  review(input: ContextReviewInput): Promise<ContextSufficiencyReviewerVerdict>;
}
