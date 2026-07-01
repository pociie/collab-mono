import type {
  PreparationIssue,
} from './preparation-issue.js';
import {
  PreparationIssueReview,
} from './preparation-issue.js';
import type {
  PreparationMaterial,
} from './preparation-material.js';
import type {
  PreparationState,
} from './preparation-state.js';

export interface RuntimePackageReadinessSnapshot {
  readonly kind: 'ready' | 'not_ready';
  readonly canPrepareRuntimePackage: boolean;
  readonly reasons: readonly string[];
}

export class RuntimePackageReadiness {
  private constructor(
    private readonly kindValue: 'ready' | 'not_ready',
    private readonly reasonValues: readonly string[],
  ) {}

  static assess(input: {
    readonly state: PreparationState;
    readonly material: PreparationMaterial;
    readonly issues: readonly PreparationIssue[];
  }): RuntimePackageReadiness {
    const issueReview = PreparationIssueReview.from(input.issues);
    if (issueReview.hasBlockingIssue()) {
      return RuntimePackageReadiness.notReady(issueReview.blockingSummaries());
    }

    if (!input.state.isReady()) {
      return RuntimePackageReadiness.notReady([RuntimePackageReadiness.stateReason(input.state)]);
    }

    if (RuntimePackageReadiness.missesRequiredConfiguration(input.material)) {
      return RuntimePackageReadiness.notReady([
        'Configuration is required before runtime package preparation.',
      ]);
    }

    return RuntimePackageReadiness.ready();
  }

  static ready(): RuntimePackageReadiness {
    return new RuntimePackageReadiness('ready', []);
  }

  static notReady(reasons: readonly string[]): RuntimePackageReadiness {
    return new RuntimePackageReadiness('not_ready', [...reasons]);
  }

  canPrepareRuntimePackage(): boolean {
    return this.kindValue === 'ready';
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  snapshot(): RuntimePackageReadinessSnapshot {
    return {
      kind: this.kindValue,
      canPrepareRuntimePackage: this.canPrepareRuntimePackage(),
      reasons: this.reasons(),
    };
  }

  private static stateReason(state: PreparationState): string {
    const snapshot = state.snapshot();
    return snapshot.reason
      ? `Runtime preparation is ${snapshot.kind}: ${snapshot.reason}`
      : `Runtime preparation is ${snapshot.kind}.`;
  }

  private static missesRequiredConfiguration(material: PreparationMaterial): boolean {
    return !material.presence(['configuration']).hasConfiguration();
  }
}
