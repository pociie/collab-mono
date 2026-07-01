// Outbound port — Context Sufficiency Reviewer (LLM).
//
// context가 작업에 충분했는지 모델이 평가한다. 실제 모델 호출은 gateway 어댑터가 구현하고,
// 호출 여부(게이팅)·매핑은 evaluate-context-sufficiency use-case가 결정한다(상위 문서 §8).

import type { ContextAgentRole, ContextRequestIntent, ContextFinding } from '../inbound/inspect-context.js';

export interface ContextReviewLoadedItem {
  readonly kind: string;
  readonly label: string;
  readonly excerpt?: string;
}

export interface ContextReviewInput {
  readonly userRequest: string;
  readonly agentRole: ContextAgentRole;
  readonly intent?: ContextRequestIntent;
  readonly loadedContext: readonly ContextReviewLoadedItem[];
  readonly inspectionStatus: 'sufficient' | 'warning' | 'insufficient';
  readonly missingContext: readonly ContextFinding[];
  readonly riskyContext: readonly ContextFinding[];
  readonly misplacedContext: readonly ContextFinding[];
  readonly exceededBudgetKinds: readonly string[];
}

export interface ContextSufficiencyVerdict {
  readonly status: 'sufficient' | 'insufficient';
  readonly missingContextCandidates: readonly string[];
  readonly rationale: string;
  // LLM reviewer가 실제로 호출됐는지(결정론적 게이팅으로 생략된 경우 false).
  readonly reviewed: boolean;
}

export interface ContextReviewer {
  review(input: ContextReviewInput): Promise<Omit<ContextSufficiencyVerdict, 'reviewed'>>;
}
