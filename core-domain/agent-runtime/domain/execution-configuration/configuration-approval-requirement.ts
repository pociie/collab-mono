import type {
  Approval,
} from './approval.js';
import type {
  ApprovalExposure,
} from './approval-exposure.js';
import type {
  Contract,
} from './contract.js';
import type {
  Grant,
} from './grant.js';

export interface ConfigurationApprovalRequirementSnapshot {
  readonly required: boolean;
  readonly reasons: readonly string[];
}

export class ConfigurationApprovalRequirement {
  private constructor(private readonly reasonValues: readonly string[]) {}

  static assess(input: {
    readonly contract: Contract;
    readonly grants: readonly Grant[];
    readonly approvals: readonly Approval[];
  }): ConfigurationApprovalRequirement {
    return new ConfigurationApprovalRequirement(
      ConfigurationApprovalEvidence.from(input).requiredReasons(),
    );
  }

  static none(): ConfigurationApprovalRequirement {
    return new ConfigurationApprovalRequirement([]);
  }

  required(): boolean {
    return this.reasonValues.length > 0;
  }

  reasons(): readonly string[] {
    return [...this.reasonValues];
  }

  snapshot(): ConfigurationApprovalRequirementSnapshot {
    return {
      required: this.required(),
      reasons: this.reasons(),
    };
  }

}

class ConfigurationApprovalEvidence {
  private constructor(private readonly exposures: readonly ApprovalExposure[]) {}

  static from(input: {
    readonly contract: Contract;
    readonly grants: readonly Grant[];
    readonly approvals: readonly Approval[];
  }): ConfigurationApprovalEvidence {
    return new ConfigurationApprovalEvidence([
      input.contract.approvalExposure(),
      ...input.grants.map(grant => grant.approvalExposure()),
      ...input.approvals.map(approval => approval.openExposure()),
    ]);
  }

  requiredReasons(): readonly string[] {
    return this.requiredExposures()
      .map(exposure => exposure.reason())
      .filter((reason): reason is string => Boolean(reason));
  }

  private requiredExposures(): readonly ApprovalExposure[] {
    return this.exposures.filter(exposure => exposure.required());
  }
}
