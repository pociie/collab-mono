import {
  Contract,
  type ContractKind,
} from './contract.js';

export interface ContractSource {
  readonly kind: ContractKind;
  readonly schemaName?: string;
  readonly requiresVerification?: boolean;
}

export interface ContractPreparation {
  prepare(source: ContractSource): Contract;
}

export class DefaultContractPreparation implements ContractPreparation {
  prepare(source: ContractSource): Contract {
    if (source.kind === 'workspace_edit_plan') {
      return Contract.workspaceEditPlan({ schemaName: source.schemaName });
    }

    if (source.kind === 'structured') {
      return Contract.structured({
        schemaName: source.schemaName,
        requiresVerification: source.requiresVerification,
      });
    }

    return Contract.text({
      requiresVerification: source.requiresVerification,
    });
  }
}
