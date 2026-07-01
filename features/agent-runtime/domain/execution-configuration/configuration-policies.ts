import type {
  ConfigurationSnapshot,
} from './configuration.js';

export interface ConfigurationCompatibilityDecisionSnapshot {
  readonly accepted: boolean;
  readonly reasons: readonly string[];
}

export class ConfigurationCompatibilityDecision {
  private constructor(
    private readonly acceptedValue: boolean,
    private readonly reasonValues: readonly string[],
  ) {}

  static accepted(): ConfigurationCompatibilityDecision {
    return new ConfigurationCompatibilityDecision(true, []);
  }

  static rejected(reasons: readonly string[]): ConfigurationCompatibilityDecision {
    return new ConfigurationCompatibilityDecision(false, [...reasons]);
  }

  accepted(): boolean {
    return this.acceptedValue;
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  snapshot(): ConfigurationCompatibilityDecisionSnapshot {
    return {
      accepted: this.acceptedValue,
      reasons: [...this.reasonValues],
    };
  }
}

export interface ExecutionConfigurationCompatibilityPolicy {
  accept(snapshot: ConfigurationSnapshot): ConfigurationCompatibilityDecision;
}

export class ConfigurationMissingApprovalReasons {
  private constructor(private readonly reasonValues: readonly string[]) {}

  static fromSnapshot(snapshot: ConfigurationSnapshot): ConfigurationMissingApprovalReasons {
    return new ConfigurationMissingApprovalReasons(
      snapshot.approvals
        .filter(approval => ConfigurationMissingApprovalReasons.requiresApproval(approval))
        .map(approval => ConfigurationMissingApprovalReasons.reasonFor(approval)),
    );
  }

  present(): boolean {
    return this.reasonValues.length > 0;
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  private static requiresApproval(
    approval: ConfigurationSnapshot['approvals'][number],
  ): boolean {
    return !approval.granted;
  }

  private static reasonFor(
    approval: ConfigurationSnapshot['approvals'][number],
  ): string {
    return `Approval required for ${approval.grantRef.id}.`;
  }
}

export class DefaultExecutionConfigurationCompatibilityPolicy implements ExecutionConfigurationCompatibilityPolicy {
  accept(snapshot: ConfigurationSnapshot): ConfigurationCompatibilityDecision {
    const missingApprovals = ConfigurationMissingApprovalReasons.fromSnapshot(snapshot);

    if (missingApprovals.present()) {
      return ConfigurationCompatibilityDecision.rejected(missingApprovals.reasons());
    }

    return ConfigurationCompatibilityDecision.accepted();
  }
}
