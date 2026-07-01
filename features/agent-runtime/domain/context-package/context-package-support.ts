import type {
  ContextPackageFindingSnapshot,
  ContextPackageLoadRef,
  ContextPackageSupportSnapshot,
} from './context-package.js';

export interface ContextPackageSupportInput {
  readonly loads: readonly ContextPackageLoadRef[];
  readonly findings?: readonly ContextPackageFindingSnapshot[];
  readonly requiresOperatorReview: boolean;
}

export interface ContextPackageRequiredLoadStateSnapshot {
  readonly missingRequiredLoadIds: readonly string[];
  readonly failedRequiredLoadIds: readonly string[];
  readonly supportsRequiredLoads: boolean;
}

export interface ContextPackageSupportFindingStateSnapshot {
  readonly findingIds: readonly string[];
  readonly hasSupportBlockingFinding: boolean;
}

export class ContextPackageRequiredLoadState {
  private constructor(
    private readonly missingRequiredLoadIdsValue: readonly string[],
    private readonly failedRequiredLoadIdsValue: readonly string[],
  ) {}

  static from(loads: readonly ContextPackageLoadRef[]): ContextPackageRequiredLoadState {
    return new ContextPackageRequiredLoadState(
      loads
        .filter(load => ContextPackageRequiredLoadState.missingRequiredLoad(load))
        .map(load => load.id),
      loads
        .filter(load => ContextPackageRequiredLoadState.failedRequiredLoad(load))
        .map(load => load.id),
    );
  }

  supportsRequiredLoads(): boolean {
    return this.missingRequiredLoadIdsValue.length === 0 &&
      this.failedRequiredLoadIdsValue.length === 0;
  }

  missingRequiredLoadIds(): readonly string[] {
    return [...this.missingRequiredLoadIdsValue];
  }

  failedRequiredLoadIds(): readonly string[] {
    return [...this.failedRequiredLoadIdsValue];
  }

  snapshot(): ContextPackageRequiredLoadStateSnapshot {
    return {
      missingRequiredLoadIds: this.missingRequiredLoadIds(),
      failedRequiredLoadIds: this.failedRequiredLoadIds(),
      supportsRequiredLoads: this.supportsRequiredLoads(),
    };
  }

  private static missingRequiredLoad(load: ContextPackageLoadRef): boolean {
    return load.required && load.status === 'planned';
  }

  private static failedRequiredLoad(load: ContextPackageLoadRef): boolean {
    return load.required && load.status === 'failed';
  }
}

export class ContextPackageSupportFindingState {
  private constructor(private readonly findingIdsValue: readonly string[]) {}

  static from(findings: readonly ContextPackageFindingSnapshot[] = []): ContextPackageSupportFindingState {
    return new ContextPackageSupportFindingState(
      findings
        .filter(finding => ContextPackageSupportFindingState.blocksSupport(finding))
        .map(finding => finding.id),
    );
  }

  hasSupportBlockingFinding(): boolean {
    return this.findingIdsValue.length > 0;
  }

  findingIds(): readonly string[] {
    return [...this.findingIdsValue];
  }

  snapshot(): ContextPackageSupportFindingStateSnapshot {
    return {
      findingIds: this.findingIds(),
      hasSupportBlockingFinding: this.hasSupportBlockingFinding(),
    };
  }

  private static blocksSupport(finding: ContextPackageFindingSnapshot): boolean {
    return finding.kind === 'missing' || finding.kind === 'stale' || finding.kind === 'unsafe';
  }
}

export class ContextPackageSupport {
  private constructor(private readonly value: ContextPackageSupportSnapshot) {}

  static assess(input: ContextPackageSupportInput): ContextPackageSupport {
    const requiredLoads = ContextPackageRequiredLoadState.from(input.loads);
    const findings = ContextPackageSupportFindingState.from(input.findings);

    return new ContextPackageSupport({
      supported: requiredLoads.supportsRequiredLoads() &&
        !findings.hasSupportBlockingFinding() &&
        !input.requiresOperatorReview,
      missingRequiredLoadIds: requiredLoads.missingRequiredLoadIds(),
      failedRequiredLoadIds: requiredLoads.failedRequiredLoadIds(),
      findingIds: findings.findingIds(),
      requiresOperatorReview: input.requiresOperatorReview,
    });
  }

  supported(): boolean {
    return this.value.supported;
  }

  missingRequiredLoadIds(): readonly string[] {
    return [...this.value.missingRequiredLoadIds];
  }

  failedRequiredLoadIds(): readonly string[] {
    return [...this.value.failedRequiredLoadIds];
  }

  findingIds(): readonly string[] {
    return [...this.value.findingIds];
  }

  requiresOperatorReview(): boolean {
    return this.value.requiresOperatorReview;
  }

  snapshot(): ContextPackageSupportSnapshot {
    return {
      supported: this.value.supported,
      missingRequiredLoadIds: [...this.value.missingRequiredLoadIds],
      failedRequiredLoadIds: [...this.value.failedRequiredLoadIds],
      findingIds: [...this.value.findingIds],
      requiresOperatorReview: this.value.requiresOperatorReview,
    };
  }
}
