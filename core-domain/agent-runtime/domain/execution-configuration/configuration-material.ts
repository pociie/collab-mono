import type {
  BoundarySource,
  BoundaryPreparation,
} from './boundary-preparation.js';
import type {
  ConfigurationCreateInput,
} from './configuration.js';
import type {
  ContractPreparation,
  ContractSource,
} from './contract-preparation.js';
import type {
  ApprovalRequirementPreparation,
  CapabilityGrantPreparation,
  CapabilityGrantSource,
} from './grant-preparation.js';

export interface ConfigurationMaterialSource {
  readonly id: string;
  readonly boundary: BoundarySource;
  readonly contract: ContractSource;
  readonly grants: readonly CapabilityGrantSource[];
  readonly selectedAgentSkillRefs?: readonly string[];
}

export interface ConfigurationMaterialPreparation {
  prepare(source: ConfigurationMaterialSource): ConfigurationCreateInput;
}

export class DefaultConfigurationMaterialPreparation implements ConfigurationMaterialPreparation {
  constructor(
    private readonly boundaryPreparation: BoundaryPreparation,
    private readonly contractPreparation: ContractPreparation,
    private readonly grantPreparation: CapabilityGrantPreparation,
    private readonly approvalPreparation: ApprovalRequirementPreparation,
  ) {}

  prepare(source: ConfigurationMaterialSource): ConfigurationCreateInput {
    const grants = this.grantPreparation.prepare({
      sources: source.grants,
      selectedAgentSkillRefs: source.selectedAgentSkillRefs,
    });
    return {
      id: source.id,
      boundary: this.boundaryPreparation.prepare(source.boundary),
      contract: this.contractPreparation.prepare(source.contract),
      grants,
      approvals: this.approvalPreparation.prepare({ grants }),
    };
  }
}
