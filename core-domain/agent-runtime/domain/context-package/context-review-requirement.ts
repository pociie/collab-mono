import type {
  RuntimeContextInspectionReport,
} from './runtime-context-inspection.js';

export interface ContextReviewRequirementSnapshot {
  readonly required: boolean;
  readonly inspectionStatus: RuntimeContextInspectionReport['status'];
  readonly reasons: readonly string[];
}

export interface ContextReviewRequirementInput {
  readonly inspection: RuntimeContextInspectionReport;
}

export class ContextReviewRequirement {
  private constructor(private readonly value: ContextReviewRequirementSnapshot) {}

  static fromSnapshot(snapshot: ContextReviewRequirementSnapshot): ContextReviewRequirement {
    return new ContextReviewRequirement({
      required: snapshot.required,
      inspectionStatus: snapshot.inspectionStatus,
      reasons: [...snapshot.reasons],
    });
  }

  static from(input: ContextReviewRequirementInput): ContextReviewRequirement {
    const reasons = input.inspection.status === 'sufficient'
      ? []
      : [
          ...input.inspection.missingContext.map(finding => finding.message),
          ...input.inspection.riskyContext.map(finding => finding.message),
          ...input.inspection.misplacedContext.map(finding => finding.message),
          ...input.inspection.budget.exceededKinds.map(kind => `context budget exceeded: ${kind}`),
        ];

    return new ContextReviewRequirement({
      required: input.inspection.status !== 'sufficient',
      inspectionStatus: input.inspection.status,
      reasons,
    });
  }

  required(): boolean {
    return this.value.required;
  }

  inspectionStatus(): RuntimeContextInspectionReport['status'] {
    return this.value.inspectionStatus;
  }

  reasons(): readonly string[] {
    return [...this.value.reasons];
  }

  snapshot(): ContextReviewRequirementSnapshot {
    return {
      required: this.value.required,
      inspectionStatus: this.value.inspectionStatus,
      reasons: [...this.value.reasons],
    };
  }
}
