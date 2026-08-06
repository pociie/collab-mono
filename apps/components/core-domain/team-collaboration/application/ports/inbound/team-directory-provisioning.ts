import type {
  TeamDirectoryMembershipRecord,
  TeamDirectoryProjectRecord,
  TeamDirectoryTeamRecord,
  TeamDirectoryUserRecord,
  TeamDirectoryWorkAreaRecord,
} from '../outbound/team-directory.js';

export type TeamDirectoryProvisioningProvider = 'notion' | 'obsidian';

export type TeamDirectoryProvisioningScope = 'storage' | 'directory';

export type TeamDirectoryProvisioningResource =
  | 'teams'
  | 'users'
  | 'memberships'
  | 'projects'
  | 'work-areas';

export type TeamDirectoryProvisioningMode = 'use-existing' | 'provision-new';

export interface TeamDirectoryProvisioningResourceBinding {
  readonly resource: TeamDirectoryProvisioningResource;
  readonly containerId: string;
  readonly collectionId: string;
}

export interface TeamDirectoryProvisioningSelection {
  readonly parentId: string;
  readonly mode: TeamDirectoryProvisioningMode;
  readonly bindings?: readonly TeamDirectoryProvisioningResourceBinding[];
}

export interface ProvisionTeamDirectoryInput {
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly provider: TeamDirectoryProvisioningProvider;
  /**
   * `storage` may create or reconcile resources and schema but must not create
   * directory rows. `directory` may only use explicit persisted bindings and
   * creates or matches the first directory rows.
   */
  readonly scope: TeamDirectoryProvisioningScope;
  readonly credentialHandleId: string;
  readonly selection: TeamDirectoryProvisioningSelection;
  readonly user: TeamDirectoryUserRecord;
  readonly team: TeamDirectoryTeamRecord;
  readonly membership: TeamDirectoryMembershipRecord;
  readonly project: TeamDirectoryProjectRecord;
  readonly workAreas: readonly TeamDirectoryWorkAreaRecord[];
}

export type TeamDirectoryProvisioningPhase =
  | 'inspect'
  | 'persist-binding'
  | 'reconcile-schema'
  | 'upsert-directory';

export type TeamDirectoryProvisioningFailureCode =
  | 'invalid-input'
  | 'unavailable'
  | 'conflict'
  | 'read-only'
  | 'invalid-schema'
  | 'cleanup-required'
  | 'internal';

export type TeamDirectoryProvisioningDiagnosticCode =
  | 'input-invalid'
  | 'authentication-rejected'
  | 'parent-not-accessible'
  | 'resource-not-accessible'
  | 'unconfirmed-existing-resource'
  | 'ambiguous-resource'
  | 'title-mismatch'
  | 'title-property-conflict'
  | 'property-type-mismatch'
  | 'rate-limited'
  | 'provider-unavailable'
  | 'write-capability-missing'
  | 'unknown-create-outcome'
  | 'partial-provider-state'
  | 'partial-binding-persist'
  | 'duplicate-stable-id'
  | 'identity-conflict'
  | 'provider-result-mismatch'
  | 'success-evidence-invalid'
  | 'internal-error';

export type TeamDirectoryProvisioningDisposition = 'matched' | 'created' | 'reconciled';

export type TeamDirectoryProvisioningResourceOutcome = 'matched' | 'created' | 'patched';

export interface TeamDirectoryProvisioningResourceReceipt {
  readonly resource: TeamDirectoryProvisioningResource;
  readonly outcome: TeamDirectoryProvisioningResourceOutcome;
  readonly addedProperties: readonly string[];
}

export interface TeamDirectoryProvisioningEntityReceipt {
  readonly kind: 'user' | 'team' | 'membership' | 'project' | 'work-area';
  readonly outcome: 'matched' | 'created' | 'reconciled';
}

export interface TeamDirectoryProvisioningReceipt {
  readonly version: 1;
  readonly receiptId: string;
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly provider: TeamDirectoryProvisioningProvider;
  readonly scope: TeamDirectoryProvisioningScope;
  readonly contractVersion: 'team-storage-v1' | 'team-directory-v1';
  readonly resourceRevision: string;
  readonly schemaRevision: string;
  readonly projectionRevision: string;
  readonly disposition: TeamDirectoryProvisioningDisposition;
  readonly resources: readonly TeamDirectoryProvisioningResourceReceipt[];
  readonly entities: readonly TeamDirectoryProvisioningEntityReceipt[];
}

export type TeamDirectoryProvisioningResult =
  | {
      readonly ok: true;
      readonly receipt: TeamDirectoryProvisioningReceipt;
      readonly diagnostics: readonly TeamDirectoryProvisioningDiagnosticCode[];
    }
  | {
      readonly ok: false;
      readonly phase: TeamDirectoryProvisioningPhase;
      readonly failureCode: TeamDirectoryProvisioningFailureCode;
      readonly retryable: boolean;
      readonly reconciliationRequired: boolean;
      readonly receiptId?: string;
      readonly diagnostics: readonly TeamDirectoryProvisioningDiagnosticCode[];
    };

export interface ProvisionTeamDirectory {
  conduct(input: ProvisionTeamDirectoryInput): Promise<TeamDirectoryProvisioningResult>;
}
