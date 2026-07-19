import type {
  RuntimeContextFinding,
  RuntimeContextInspectionAgentRole,
  RuntimeContextInspectionIntent,
  RuntimeContextInspectionLoadedItem,
  RuntimeContextInspectionReport,
} from './runtime-context-inspection.js';
import {
  type ContextReviewRequirementSnapshot,
  ContextReviewRequirement,
} from './context-review-requirement.js';

export interface ContextSufficiencyReviewInput {
  readonly userRequest: string;
  readonly agentRole: RuntimeContextInspectionAgentRole;
  readonly intent?: RuntimeContextInspectionIntent;
  readonly loadedContext: readonly RuntimeContextInspectionLoadedItem[];
  readonly inspection: RuntimeContextInspectionReport;
}

export interface ContextSufficiencyReviewLoadedItem {
  readonly kind: string;
  readonly label: string;
  readonly excerpt?: string;
}

export interface ContextSufficiencyReviewerRequest {
  readonly userRequest: string;
  readonly agentRole: RuntimeContextInspectionAgentRole;
  readonly intent?: RuntimeContextInspectionIntent;
  readonly loadedContext: readonly ContextSufficiencyReviewLoadedItem[];
  readonly inspectionStatus: RuntimeContextInspectionReport['status'];
  readonly missingContext: readonly RuntimeContextFinding[];
  readonly riskyContext: readonly RuntimeContextFinding[];
  readonly misplacedContext: readonly RuntimeContextFinding[];
  readonly exceededBudgetKinds: readonly string[];
}

export interface ContextSufficiencyReviewerVerdict {
  readonly status: 'sufficient' | 'insufficient';
  readonly missingContextCandidates: readonly string[];
  readonly rationale: string;
}

export interface ContextSufficiencyVerdict extends ContextSufficiencyReviewerVerdict {
  readonly reviewed: boolean;
}

export interface ContextSufficiencyReviewPath<T> {
  reviewSkipped(verdict: ContextSufficiencyVerdict): T;
  reviewerRequired(request: ContextSufficiencyReviewerRequest): T;
}

const cloneFinding = (finding: RuntimeContextFinding): RuntimeContextFinding => ({ ...finding });

const cloneLoadedItem = (
  item: RuntimeContextInspectionLoadedItem,
): RuntimeContextInspectionLoadedItem => ({ ...item });

const cloneInspectionReport = (
  report: RuntimeContextInspectionReport,
): RuntimeContextInspectionReport => ({
  status: report.status,
  budget: {
    usedByKind: { ...report.budget.usedByKind },
    exceededKinds: [...report.budget.exceededKinds],
  },
  missingContext: report.missingContext.map(cloneFinding),
  riskyContext: report.riskyContext.map(cloneFinding),
  misplacedContext: report.misplacedContext.map(cloneFinding),
  recommendations: [...report.recommendations],
  traceSummary: report.traceSummary,
});

const cloneReviewInput = (
  input: ContextSufficiencyReviewInput,
): ContextSufficiencyReviewInput => ({
  userRequest: input.userRequest,
  agentRole: input.agentRole,
  intent: input.intent,
  loadedContext: input.loadedContext.map(cloneLoadedItem),
  inspection: cloneInspectionReport(input.inspection),
});

const cloneReviewerRequest = (
  request: ContextSufficiencyReviewerRequest,
): ContextSufficiencyReviewerRequest => ({
  userRequest: request.userRequest,
  agentRole: request.agentRole,
  intent: request.intent,
  loadedContext: request.loadedContext.map(item => ({ ...item })),
  inspectionStatus: request.inspectionStatus,
  missingContext: request.missingContext.map(cloneFinding),
  riskyContext: request.riskyContext.map(cloneFinding),
  misplacedContext: request.misplacedContext.map(cloneFinding),
  exceededBudgetKinds: [...request.exceededBudgetKinds],
});

const cloneVerdict = (verdict: ContextSufficiencyVerdict): ContextSufficiencyVerdict => ({
  ...verdict,
  missingContextCandidates: [...verdict.missingContextCandidates],
});

export class ContextSufficiencyReviewPlan {
  private constructor(
    private readonly requirementValue: ContextReviewRequirementSnapshot,
    private readonly requestValue: ContextSufficiencyReviewerRequest,
  ) {}

  static from(input: {
    readonly requirement: ContextReviewRequirement;
    readonly request: ContextSufficiencyReviewerRequest;
  }): ContextSufficiencyReviewPlan {
    return new ContextSufficiencyReviewPlan(
      input.requirement.snapshot(),
      cloneReviewerRequest(input.request),
    );
  }

  reviewRequirement(): ContextReviewRequirement {
    return ContextReviewRequirement.fromSnapshot(this.requirementValue);
  }

  requiresReviewer(): boolean {
    return this.requirementValue.required;
  }

  immediateVerdict(): ContextSufficiencyVerdict | undefined {
    if (this.requiresReviewer()) return undefined;
    return this.skippedReviewVerdict();
  }

  selectPath<T>(path: ContextSufficiencyReviewPath<T>): T {
    if (this.requiresReviewer()) return path.reviewerRequired(this.reviewerRequest());
    return path.reviewSkipped(this.skippedReviewVerdict());
  }

  reviewerRequest(): ContextSufficiencyReviewerRequest {
    return cloneReviewerRequest(this.requestValue);
  }

  reviewedVerdict(verdict: ContextSufficiencyReviewerVerdict): ContextSufficiencyVerdict {
    return cloneVerdict({
      ...verdict,
      missingContextCandidates: [...verdict.missingContextCandidates],
      reviewed: true,
    });
  }

  private skippedReviewVerdict(): ContextSufficiencyVerdict {
    return {
      status: 'sufficient',
      missingContextCandidates: [],
      rationale: '결정론적 context 점검을 통과해 LLM 리뷰를 생략했습니다.',
      reviewed: false,
    };
  }
}

export class ContextSufficiencyReview {
  private constructor(private readonly input: ContextSufficiencyReviewInput) {}

  static from(input: ContextSufficiencyReviewInput): ContextSufficiencyReview {
    return new ContextSufficiencyReview(cloneReviewInput(input));
  }

  reviewRequirement(): ContextReviewRequirement {
    return ContextReviewRequirement.from({
      inspection: this.input.inspection,
    });
  }

  reviewPlan(): ContextSufficiencyReviewPlan {
    return ContextSufficiencyReviewPlan.from({
      requirement: this.reviewRequirement(),
      request: this.reviewerRequest(),
    });
  }

  requiresReviewer(): boolean {
    return this.reviewPlan().requiresReviewer();
  }

  immediateVerdict(): ContextSufficiencyVerdict | undefined {
    return this.reviewPlan().immediateVerdict();
  }

  reviewerRequest(): ContextSufficiencyReviewerRequest {
    return {
      userRequest: this.input.userRequest,
      agentRole: this.input.agentRole,
      intent: this.input.intent,
      loadedContext: this.input.loadedContext.map(item => ({
        kind: item.kind,
        label: item.label,
        excerpt: item.excerpt,
      })),
      inspectionStatus: this.input.inspection.status,
      missingContext: this.input.inspection.missingContext.map(finding => ({ ...finding })),
      riskyContext: this.input.inspection.riskyContext.map(finding => ({ ...finding })),
      misplacedContext: this.input.inspection.misplacedContext.map(finding => ({ ...finding })),
      exceededBudgetKinds: [...this.input.inspection.budget.exceededKinds],
    };
  }

  reviewedVerdict(verdict: ContextSufficiencyReviewerVerdict): ContextSufficiencyVerdict {
    return this.reviewPlan().reviewedVerdict(verdict);
  }
}
