import { describe, expect, it } from 'vitest';
import type { ContextReviewer } from '../application/ports/outbound/context-reviewer.js';
import {
  ContextSufficiencyReview,
} from '../domain/context-package/index.js';
import {
  ContextSufficiencyReviewRunner,
  createEvaluateContextSufficiencyUseCase,
  type ContextSufficiencyReviewPlanAssembly,
} from '../application/use-cases/evaluate-context-sufficiency-use-case.js';

describe('createEvaluateContextSufficiencyUseCase', () => {
  it('returns the immediate domain verdict without calling the reviewer', async () => {
    let reviewCalls = 0;
    const reviewer: ContextReviewer = {
      async review() {
        reviewCalls += 1;
        return {
          status: 'insufficient',
          missingContextCandidates: ['should-not-run'],
          rationale: 'not used',
        };
      },
    };

    const verdict = await createEvaluateContextSufficiencyUseCase(reviewer)
      .conduct({
        userRequest: 'summarize',
        agentRole: 'orchestrator',
        loadedContext: [],
        inspection: inspection('sufficient'),
      });

    expect(verdict).toEqual({
      status: 'sufficient',
      missingContextCandidates: [],
      rationale: '결정론적 context 점검을 통과해 LLM 리뷰를 생략했습니다.',
      reviewed: false,
    });
    expect(reviewCalls).toBe(0);
  });

  it('delegates insufficient review plans to the reviewer collaborator', async () => {
    const requests: unknown[] = [];
    const reviewer: ContextReviewer = {
      async review(input) {
        requests.push(input);
        return {
          status: 'insufficient',
          missingContextCandidates: ['src/App.tsx'],
          rationale: 'Need target file.',
        };
      },
    };
    const plan = ContextSufficiencyReview.from({
      userRequest: 'edit app',
      agentRole: 'sub_agent',
      intent: 'workspace_edit',
      loadedContext: [{
        kind: 'workspace_directory',
        label: 'app',
        path: '/workspace/app',
        excerpt: 'src/App.tsx',
      }],
      inspection: inspection('insufficient'),
    }).reviewPlan();

    const verdict = await new ContextSufficiencyReviewRunner(reviewer).run(plan);

    expect(requests).toEqual([expect.objectContaining({
      userRequest: 'edit app',
      inspectionStatus: 'insufficient',
    })]);
    expect(verdict).toEqual({
      status: 'insufficient',
      missingContextCandidates: ['src/App.tsx'],
      rationale: 'Need target file.',
      reviewed: true,
    });
  });

  it('selects the review path from the domain review plan', () => {
    const sufficientPath = ContextSufficiencyReview.from({
      userRequest: 'summarize',
      agentRole: 'orchestrator',
      loadedContext: [],
      inspection: inspection('sufficient'),
    }).reviewPlan().selectPath({
      reviewSkipped: verdict => `skipped:${verdict.status}`,
      reviewerRequired: request => `review:${request.inspectionStatus}`,
    });
    const insufficientPath = ContextSufficiencyReview.from({
      userRequest: 'edit app',
      agentRole: 'sub_agent',
      loadedContext: [],
      inspection: inspection('insufficient'),
    }).reviewPlan().selectPath({
      reviewSkipped: verdict => `skipped:${verdict.status}`,
      reviewerRequired: request => `review:${request.inspectionStatus}`,
    });

    expect(sufficientPath).toBe('skipped:sufficient');
    expect(insufficientPath).toBe('review:insufficient');
  });

  it('assembles the review plan through an injected plan assembler', async () => {
    const received: unknown[] = [];
    const reviewer: ContextReviewer = {
      async review(input) {
        received.push({
          stage: 'reviewer',
          userRequest: input.userRequest,
          inspectionStatus: input.inspectionStatus,
        });
        return {
          status: 'insufficient',
          missingContextCandidates: ['src/Injected.tsx'],
          rationale: 'Need injected target file.',
        };
      },
    };
    const planAssembler: ContextSufficiencyReviewPlanAssembly = {
      assemble(input) {
        received.push({
          stage: 'assembler',
          userRequest: input.userRequest,
        });
        return ContextSufficiencyReview.from({
          userRequest: 'injected request',
          agentRole: 'sub_agent',
          loadedContext: [],
          inspection: inspection('insufficient'),
        }).reviewPlan();
      },
    };

    const verdict = await createEvaluateContextSufficiencyUseCase(reviewer, {
      planAssembler,
    }).conduct({
      userRequest: 'original request',
      agentRole: 'orchestrator',
      loadedContext: [],
      inspection: inspection('sufficient'),
    });

    expect(verdict).toEqual({
      status: 'insufficient',
      missingContextCandidates: ['src/Injected.tsx'],
      rationale: 'Need injected target file.',
      reviewed: true,
    });
    expect(received).toEqual([
      {
        stage: 'assembler',
        userRequest: 'original request',
      },
      {
        stage: 'reviewer',
        userRequest: 'injected request',
        inspectionStatus: 'insufficient',
      },
    ]);
  });
});

const inspection = (
  status: 'sufficient' | 'insufficient',
) => ({
  status,
  budget: {
    usedByKind: {},
    exceededKinds: status === 'insufficient' ? ['workspace'] : [],
  },
  missingContext: status === 'insufficient'
    ? [{ code: 'missing_target', message: 'Target context is missing.' }]
    : [],
  riskyContext: [],
  misplacedContext: [],
  recommendations: [],
  traceSummary: `Context ${status}`,
});
