import { describe, expect, it } from 'vitest';
import {
  ContextSufficiencyReview,
  type RuntimeContextInspectionReport,
} from './index.js';

const inspection = (
  status: RuntimeContextInspectionReport['status'],
): RuntimeContextInspectionReport => ({
  status,
  budget: {
    usedByKind: {},
    exceededKinds: status === 'insufficient' ? ['workspace'] : [],
  },
  missingContext: status === 'insufficient'
    ? [{ code: 'missing_target', message: '대상 파일 컨텍스트가 없습니다.' }]
    : [],
  riskyContext: [],
  misplacedContext: [],
  recommendations: [],
  traceSummary: `Context ${status}`,
});

describe('ContextSufficiencyReview', () => {
  it('settles sufficient deterministic inspections without reviewer cost', () => {
    const review = ContextSufficiencyReview.from({
      userRequest: 'summarize this',
      agentRole: 'orchestrator',
      loadedContext: [{ kind: 'chat_message', label: 'latest', excerpt: 'hello' }],
      inspection: inspection('sufficient'),
    });

    expect(review.requiresReviewer()).toBe(false);
    expect(review.reviewRequirement().snapshot()).toEqual({
      required: false,
      inspectionStatus: 'sufficient',
      reasons: [],
    });
    expect(review.reviewPlan().reviewRequirement().snapshot()).toEqual({
      required: false,
      inspectionStatus: 'sufficient',
      reasons: [],
    });
    expect(review.reviewPlan().requiresReviewer()).toBe(false);
    expect(review.immediateVerdict()).toEqual({
      status: 'sufficient',
      missingContextCandidates: [],
      rationale: '결정론적 context 점검을 통과해 LLM 리뷰를 생략했습니다.',
      reviewed: false,
    });
    expect(review.reviewPlan().immediateVerdict()).toEqual(review.immediateVerdict());
  });

  it('projects insufficient inspections into reviewer requests', () => {
    const review = ContextSufficiencyReview.from({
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
    });

    expect(review.requiresReviewer()).toBe(true);
    expect(review.reviewPlan().requiresReviewer()).toBe(true);
    expect(review.reviewRequirement().snapshot()).toEqual({
      required: true,
      inspectionStatus: 'insufficient',
      reasons: [
        '대상 파일 컨텍스트가 없습니다.',
        'context budget exceeded: workspace',
      ],
    });
    expect(review.immediateVerdict()).toBeUndefined();
    expect(review.reviewerRequest()).toEqual({
      userRequest: 'edit app',
      agentRole: 'sub_agent',
      intent: 'workspace_edit',
      loadedContext: [{
        kind: 'workspace_directory',
        label: 'app',
        excerpt: 'src/App.tsx',
      }],
      inspectionStatus: 'insufficient',
      missingContext: [{ code: 'missing_target', message: '대상 파일 컨텍스트가 없습니다.' }],
      riskyContext: [],
      misplacedContext: [],
      exceededBudgetKinds: ['workspace'],
    });
    expect(review.reviewPlan().reviewerRequest()).toEqual(review.reviewerRequest());
    expect(review.reviewedVerdict({
      status: 'insufficient',
      missingContextCandidates: ['src/App.tsx'],
      rationale: 'need target file',
    })).toEqual({
      status: 'insufficient',
      missingContextCandidates: ['src/App.tsx'],
      rationale: 'need target file',
      reviewed: true,
    });
  });

  it('keeps review plan request and verdict collections isolated', () => {
    const review = ContextSufficiencyReview.from({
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
    });
    const plan = review.reviewPlan();
    const request = plan.reviewerRequest();

    (request.loadedContext as Array<{ kind: string; label: string; excerpt?: string }>).push({
      kind: 'mutated',
      label: 'mutated',
    });
    (request.missingContext as Array<{ code: string; message: string }>).push({
      code: 'mutated',
      message: 'mutated',
    });
    (request.exceededBudgetKinds as string[]).push('mutated');

    expect(plan.reviewerRequest()).toEqual(review.reviewerRequest());

    const verdict = plan.reviewedVerdict({
      status: 'insufficient',
      missingContextCandidates: ['src/App.tsx'],
      rationale: 'need target file',
    });

    (verdict.missingContextCandidates as string[]).push('mutated');

    expect(plan.reviewedVerdict({
      status: 'insufficient',
      missingContextCandidates: ['src/App.tsx'],
      rationale: 'need target file',
    })).toEqual({
      status: 'insufficient',
      missingContextCandidates: ['src/App.tsx'],
      rationale: 'need target file',
      reviewed: true,
    });
  });

  it('keeps review input isolated from source mutation', () => {
    const source = {
      userRequest: 'edit app',
      agentRole: 'sub_agent' as const,
      intent: 'workspace_edit' as const,
      loadedContext: [{
        kind: 'workspace_directory',
        label: 'app',
        path: '/workspace/app',
        excerpt: 'src/App.tsx',
      }],
      inspection: inspection('insufficient'),
    };
    const review = ContextSufficiencyReview.from(source);

    source.loadedContext[0] = {
      ...source.loadedContext[0],
      label: 'mutated context',
    };
    (source.inspection.missingContext as RuntimeContextFindingMutable[]).push({
      code: 'mutated',
      message: 'mutated missing context',
    });
    (source.inspection.budget.exceededKinds as string[]).push('mutated-budget');

    expect(review.reviewerRequest()).toEqual({
      userRequest: 'edit app',
      agentRole: 'sub_agent',
      intent: 'workspace_edit',
      loadedContext: [{
        kind: 'workspace_directory',
        label: 'app',
        excerpt: 'src/App.tsx',
      }],
      inspectionStatus: 'insufficient',
      missingContext: [{ code: 'missing_target', message: '대상 파일 컨텍스트가 없습니다.' }],
      riskyContext: [],
      misplacedContext: [],
      exceededBudgetKinds: ['workspace'],
    });
  });
});

type RuntimeContextFindingMutable = RuntimeContextInspectionReport['missingContext'][number];
