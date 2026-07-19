export type PreparationIssueKind =
  | 'missing_material'
  | 'incompatible_configuration'
  | 'failed_gate'
  | 'blocked_clearance';

export type PreparationIssueSeverity =
  | 'info'
  | 'warning'
  | 'blocking';

export interface PreparationIssueSnapshot {
  readonly kind: PreparationIssueKind;
  readonly severity: PreparationIssueSeverity;
  readonly summary: string;
  readonly material?: string;
}

export interface PreparationIssueReviewSnapshot {
  readonly issues: readonly PreparationIssueSnapshot[];
  readonly issueCount: number;
  readonly blockingIssueCount: number;
  readonly blockingSummaries: readonly string[];
  readonly primaryBlockingSummary?: string;
}

export class PreparationIssue {
  private constructor(private readonly props: PreparationIssueSnapshot) {}

  static missingMaterial(material: string): PreparationIssue {
    return new PreparationIssue({
      kind: 'missing_material',
      severity: 'blocking',
      summary: `${material} is required before runtime preparation can continue.`,
      material,
    });
  }

  static incompatibleConfiguration(summary: string): PreparationIssue {
    return new PreparationIssue({
      kind: 'incompatible_configuration',
      severity: 'blocking',
      summary,
    });
  }

  static failedGate(summary: string): PreparationIssue {
    return new PreparationIssue({
      kind: 'failed_gate',
      severity: 'blocking',
      summary,
    });
  }

  static blockedClearance(summary: string): PreparationIssue {
    return new PreparationIssue({
      kind: 'blocked_clearance',
      severity: 'blocking',
      summary,
    });
  }

  static fromSnapshot(snapshot: PreparationIssueSnapshot): PreparationIssue {
    return new PreparationIssue({ ...snapshot });
  }

  blocksPreparation(): boolean {
    return this.props.severity === 'blocking';
  }

  summary(): string {
    return this.props.summary;
  }

  snapshot(): PreparationIssueSnapshot {
    return { ...this.props };
  }
}

export class PreparationIssueReview {
  private constructor(private readonly issueCollection: PreparationIssueCollection) {}

  static from(issues: readonly PreparationIssue[]): PreparationIssueReview {
    return new PreparationIssueReview(
      PreparationIssueCollection.from(issues),
    );
  }

  hasBlockingIssue(): boolean {
    return this.blockingIssueCount() > 0;
  }

  issueCount(): number {
    return this.issueCollection.issueCount();
  }

  blockingIssueCount(): number {
    return this.issueCollection.blockingIssueCount();
  }

  blockingSummaries(): readonly string[] {
    return this.issueCollection.blockingSummaries();
  }

  summaries(): readonly string[] {
    return this.issueCollection.summaries();
  }

  primaryBlockingSummary(): string | undefined {
    return this.blockingSummaries()[0];
  }

  issues(): readonly PreparationIssueSnapshot[] {
    return this.issueCollection.issues();
  }

  snapshot(): PreparationIssueReviewSnapshot {
    return {
      issues: this.issues(),
      issueCount: this.issueCount(),
      blockingIssueCount: this.blockingIssueCount(),
      blockingSummaries: this.blockingSummaries(),
      primaryBlockingSummary: this.primaryBlockingSummary(),
    };
  }

}

class PreparationIssueCollection {
  private constructor(private readonly issuesValue: readonly PreparationIssue[]) {}

  static from(issues: readonly PreparationIssue[]): PreparationIssueCollection {
    return new PreparationIssueCollection(
      issues.map(issue => PreparationIssue.fromSnapshot(issue.snapshot())),
    );
  }

  issueCount(): number {
    return this.issuesValue.length;
  }

  blockingIssueCount(): number {
    return this.blockingIssues().length;
  }

  blockingSummaries(): readonly string[] {
    return this.blockingIssues().map(issue => issue.summary());
  }

  summaries(): readonly string[] {
    return this.issuesValue.map(issue => issue.summary());
  }

  issues(): readonly PreparationIssueSnapshot[] {
    return this.issuesValue.map(issue => issue.snapshot());
  }

  private blockingIssues(): readonly PreparationIssue[] {
    return this.issuesValue.filter(issue => issue.blocksPreparation());
  }
}
