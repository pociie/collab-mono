import type { ProvisionTeamDirectory } from '../../inbound.js';
import {
  TeamNotionDirectoryProvisioner,
  type TeamNotionDirectoryProvisionerDependencies,
  type TeamNotionPersistedResourceBinding,
} from '../../adapters/outbound/notion/team-notion-directory-provisioner.adapter.js';
import type {
  TeamDirectoryProvisioner,
  TeamDirectoryProvisioningOutcome,
  TeamDirectoryProvisioningSuccessEvidence,
  TeamDirectoryReceiptDigester,
} from '../../application/ports/outbound/team-directory-provisioning.js';
import { createProvisionTeamDirectoryUseCase } from '../../application/use-cases/team-directory/provision-team-directory-use-case.js';

export type {
  TeamDirectoryProvisioner,
  TeamDirectoryProvisioningOutcome,
  TeamDirectoryProvisioningSuccessEvidence,
  TeamDirectoryReceiptDigester,
  TeamNotionDirectoryProvisionerDependencies,
  TeamNotionPersistedResourceBinding,
};

export function createTeamNotionDirectoryProvisioner(
  dependencies: TeamNotionDirectoryProvisionerDependencies,
): TeamDirectoryProvisioner {
  return new TeamNotionDirectoryProvisioner(dependencies);
}

export function createTeamDirectoryProvisioningComposition(dependencies: {
  readonly provisioner: TeamDirectoryProvisioner;
  readonly receiptDigester: TeamDirectoryReceiptDigester;
}): ProvisionTeamDirectory {
  return createProvisionTeamDirectoryUseCase(dependencies);
}
