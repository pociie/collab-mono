// Evaluate Context Sufficiency use-case — 비용 게이팅 + reviewer 호출.
//
// 설계 문서: resources/plan/context-engineering-sufficiency.md

import type {
  EvaluateContextSufficiency,
  EvaluateContextSufficiencyInput,
} from '../ports/inbound/evaluate-context-sufficiency.js';
import type { ContextReviewer, ContextSufficiencyVerdict } from '../ports/outbound/context-reviewer.js';

export function createEvaluateContextSufficiencyUseCase(
  reviewer: ContextReviewer,
): EvaluateContextSufficiency {
  return {
    async conduct(input: EvaluateContextSufficiencyInput): Promise<ContextSufficiencyVerdict> {
      // 결정론적 점검이 충분하면 LLM을 호출하지 않는다(비용 게이팅).
      if (input.inspection.status === 'sufficient') {
        return {
          status: 'sufficient',
          missingContextCandidates: [],
          rationale: '결정론적 context 점검을 통과해 LLM 리뷰를 생략했습니다.',
          reviewed: false,
        };
      }

      const verdict = await reviewer.review({
        userRequest: input.userRequest,
        agentRole: input.agentRole,
        intent: input.intent,
        loadedContext: input.loadedContext.map(item => ({
          kind: item.kind,
          label: item.label,
          excerpt: item.excerpt,
        })),
        inspectionStatus: input.inspection.status,
        missingContext: input.inspection.missingContext,
        riskyContext: input.inspection.riskyContext,
        misplacedContext: input.inspection.misplacedContext,
        exceededBudgetKinds: input.inspection.budget.exceededKinds,
      });

      return { ...verdict, reviewed: true };
    },
  };
}
