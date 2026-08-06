import type {
  ProvisionTeamDirectoryInput,
  TeamDirectoryProvisioningDiagnosticCode,
  TeamDirectoryProvisioningDisposition,
  TeamDirectoryProvisioningEntityReceipt,
  TeamDirectoryProvisioningFailureCode,
  TeamDirectoryProvisioningPhase,
  TeamDirectoryProvisioningProvider,
  TeamDirectoryProvisioningResourceReceipt,
} from '../inbound/team-directory-provisioning.js';

export interface TeamDirectoryProvisioningSuccessEvidence {
  readonly provider: TeamDirectoryProvisioningProvider;
  readonly resourceRevision: string;
  readonly schemaRevision: string;
  readonly projectionRevision: string;
  readonly disposition: TeamDirectoryProvisioningDisposition;
  readonly resources: readonly TeamDirectoryProvisioningResourceReceipt[];
  readonly entities: readonly TeamDirectoryProvisioningEntityReceipt[];
}

export type TeamDirectoryProvisioningOutcome =
  | {
      readonly ok: true;
      readonly provider: TeamDirectoryProvisioningProvider;
      readonly evidence: TeamDirectoryProvisioningSuccessEvidence;
      readonly diagnostics: readonly TeamDirectoryProvisioningDiagnosticCode[];
    }
  | {
      readonly ok: false;
      readonly provider: TeamDirectoryProvisioningProvider;
      readonly phase: TeamDirectoryProvisioningPhase;
      readonly failureCode: TeamDirectoryProvisioningFailureCode;
      readonly retryable: boolean;
      readonly reconciliationRequired: boolean;
      readonly diagnostics: readonly TeamDirectoryProvisioningDiagnosticCode[];
    };

export interface TeamDirectoryProvisioner {
  provision(input: ProvisionTeamDirectoryInput): Promise<TeamDirectoryProvisioningOutcome>;
}

export interface TeamDirectoryReceiptDigester {
  digest(canonicalReceipt: string): Promise<string> | string;
}
