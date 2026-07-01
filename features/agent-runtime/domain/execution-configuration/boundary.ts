import type {
  Grant,
  GrantKind,
} from './grant.js';

export interface BoundarySnapshot {
  readonly allowedGrantKinds: readonly GrantKind[];
  readonly workspacePath?: string;
  readonly sandboxMode?: string;
}

export interface GrantBoundaryFitSnapshot {
  readonly accepted: boolean;
  readonly reasons: readonly string[];
  readonly grantKind: GrantKind;
}

export class GrantBoundaryFit {
  private constructor(
    private readonly acceptedValue: boolean,
    private readonly reasonValues: readonly string[],
    private readonly grantKindValue: GrantKind,
  ) {}

  static accepted(grant: Grant): GrantBoundaryFit {
    return new GrantBoundaryFit(true, [], grant.kind());
  }

  static rejected(input: {
    readonly grant: Grant;
    readonly reasons: readonly string[];
  }): GrantBoundaryFit {
    return new GrantBoundaryFit(false, [...input.reasons], input.grant.kind());
  }

  accepted(): boolean {
    return this.acceptedValue;
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  summary(): string {
    return this.reasons()[0] ?? 'Grant exceeds configured runtime boundary.';
  }

  snapshot(): GrantBoundaryFitSnapshot {
    return {
      accepted: this.acceptedValue,
      reasons: this.reasons(),
      grantKind: this.grantKindValue,
    };
  }
}

const allGrantKinds: readonly GrantKind[] = [
  'tool',
  'skill',
  'mcp',
  'assistant_hook',
  'runtime_policy_hook',
];

export class Boundary {
  private constructor(private readonly props: BoundarySnapshot) {}

  static unrestricted(input: {
    readonly workspacePath?: string;
    readonly sandboxMode?: string;
  } = {}): Boundary {
    return new Boundary({
      allowedGrantKinds: allGrantKinds,
      workspacePath: input.workspacePath,
      sandboxMode: input.sandboxMode,
    });
  }

  static permitKinds(input: BoundarySnapshot): Boundary {
    return new Boundary({
      allowedGrantKinds: [...input.allowedGrantKinds],
      workspacePath: input.workspacePath,
      sandboxMode: input.sandboxMode,
    });
  }

  static fromSnapshot(snapshot: BoundarySnapshot): Boundary {
    return Boundary.permitKinds(snapshot);
  }

  grantFit(grant: Grant): GrantBoundaryFit {
    if (!this.acceptsKind(grant.kind())) {
      return GrantBoundaryFit.rejected({
        grant,
        reasons: [`${grant.kind()} grant is outside the configured runtime boundary.`],
      });
    }

    return GrantBoundaryFit.accepted(grant);
  }

  allows(grant: Grant): boolean {
    return this.grantFit(grant).accepted();
  }

  snapshot(): BoundarySnapshot {
    return {
      allowedGrantKinds: [...this.props.allowedGrantKinds],
      workspacePath: this.props.workspacePath,
      sandboxMode: this.props.sandboxMode,
    };
  }

  private acceptsKind(kind: GrantKind): boolean {
    return this.props.allowedGrantKinds.includes(kind);
  }
}
