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
  readonly conditions: readonly RuntimePreparationReadinessConditionSnapshot[];
}

export interface RuntimePreparationReadinessConditionSnapshot {
  readonly kind: 'skill_package';
  readonly packageRef: string;
  readonly name?: string;
  readonly status: 'observed' | 'required';
  readonly summary: string;
}

export interface RuntimePreparationSkillPackageConditionInput {
  readonly packageRef: string;
  readonly name?: string;
  readonly required?: boolean;
}

export class RuntimePreparationReadinessCondition {
  private constructor(private readonly value: RuntimePreparationReadinessConditionSnapshot) {}

  static skillPackage(
    input: RuntimePreparationSkillPackageConditionInput,
  ): RuntimePreparationReadinessCondition {
    const packageRef = input.packageRef.trim();
    if (!packageRef) {
      throw new Error('Skill package readiness condition requires a packageRef.');
    }

    const name = input.name?.trim() || undefined;
    const label = name ?? packageRef;
    const status = input.required ? 'required' : 'observed';
    return new RuntimePreparationReadinessCondition({
      kind: 'skill_package',
      packageRef,
      name,
      status,
      summary: input.required
        ? `Skill package ${label} is required for runtime preparation.`
        : `Skill package ${label} is observed for runtime preparation.`,
    });
  }

  static fromSnapshot(
    snapshot: RuntimePreparationReadinessConditionSnapshot,
  ): RuntimePreparationReadinessCondition {
    return new RuntimePreparationReadinessCondition({ ...snapshot });
  }

  snapshot(): RuntimePreparationReadinessConditionSnapshot {
    return { ...this.value };
  }
}

export class RuntimePackageReadiness {
  private constructor(
    private readonly kindValue: 'ready' | 'not_ready',
    private readonly reasonValues: readonly string[],
    private readonly conditionValues: readonly RuntimePreparationReadinessCondition[],
  ) {}

  static assess(input: {
    readonly state: PreparationState;
    readonly material: PreparationMaterial;
    readonly issues: readonly PreparationIssue[];
    readonly conditions?: readonly RuntimePreparationReadinessCondition[];
  }): RuntimePackageReadiness {
    const conditions = input.conditions ?? [];
    const issueReview = PreparationIssueReview.from(input.issues);
    if (issueReview.hasBlockingIssue()) {
      return RuntimePackageReadiness.notReady(issueReview.blockingSummaries(), conditions);
    }

    if (!input.state.isReady()) {
      return RuntimePackageReadiness.notReady(
        [RuntimePackageReadiness.stateReason(input.state)],
        conditions,
      );
    }

    if (RuntimePackageReadiness.missesRequiredConfiguration(input.material)) {
      return RuntimePackageReadiness.notReady([
        'Configuration is required before runtime package preparation.',
      ], conditions);
    }

    return RuntimePackageReadiness.ready(conditions);
  }

  static ready(
    conditions: readonly RuntimePreparationReadinessCondition[] = [],
  ): RuntimePackageReadiness {
    return new RuntimePackageReadiness('ready', [], conditions);
  }

  static notReady(
    reasons: readonly string[],
    conditions: readonly RuntimePreparationReadinessCondition[] = [],
  ): RuntimePackageReadiness {
    return new RuntimePackageReadiness('not_ready', [...reasons], conditions);
  }

  canPrepareRuntimePackage(): boolean {
    return this.kindValue === 'ready';
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  conditions(): readonly RuntimePreparationReadinessCondition[] {
    return [...this.conditionValues];
  }

  snapshot(): RuntimePackageReadinessSnapshot {
    return {
      kind: this.kindValue,
      canPrepareRuntimePackage: this.canPrepareRuntimePackage(),
      reasons: this.reasons(),
      conditions: this.conditions().map(condition => condition.snapshot()),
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
