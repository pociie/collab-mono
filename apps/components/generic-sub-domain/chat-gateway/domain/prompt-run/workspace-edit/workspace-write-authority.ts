export const WORKSPACE_WRITE_AUTHORITY_POLICY_VERSION = 'workspace-write-authority-v1' as const;

export const WORKSPACE_WRITE_AUTHORITY_OPERATION = 'workspace_edit_plan' as const;

export const WORKSPACE_WRITE_AUTHORITY_REASON_CODES = Object.freeze([
  'workspace_write_authority_unavailable',
  'workspace_write_authority_material_malformed',
  'workspace_write_authority_request_mismatch',
  'workspace_write_authority_operation_mismatch',
  'workspace_write_authority_root_unverified',
  'workspace_write_authority_root_mismatch',
  'workspace_write_authority_not_yet_valid',
  'workspace_write_authority_expired',
  'workspace_write_authority_revision_stale',
  'workspace_write_authority_revoked',
  'workspace_write_authority_cancelled',
  'workspace_write_authority_consumed',
  'workspace_write_authority_run_unbound',
  'workspace_write_authority_run_mismatch',
  'workspace_write_authority_approval_unsettled',
] as const);

export type WorkspaceWriteAuthorityPolicyVersion = 'workspace-write-authority-v1';

export type WorkspaceWriteAuthorityOperation = 'workspace_edit_plan';

export type WorkspaceWriteAuthorityReasonCode =
  | 'workspace_write_authority_unavailable'
  | 'workspace_write_authority_material_malformed'
  | 'workspace_write_authority_request_mismatch'
  | 'workspace_write_authority_operation_mismatch'
  | 'workspace_write_authority_root_unverified'
  | 'workspace_write_authority_root_mismatch'
  | 'workspace_write_authority_not_yet_valid'
  | 'workspace_write_authority_expired'
  | 'workspace_write_authority_revision_stale'
  | 'workspace_write_authority_revoked'
  | 'workspace_write_authority_cancelled'
  | 'workspace_write_authority_consumed'
  | 'workspace_write_authority_run_unbound'
  | 'workspace_write_authority_run_mismatch'
  | 'workspace_write_authority_approval_unsettled';

export type WorkspaceWriteAuthorityRevocationState = 'active' | 'revoked';
export type WorkspaceWriteAuthorityCancellationState = 'active' | 'cancelled';
export type WorkspaceWriteAuthorityConsumptionState = 'available' | 'consumed';

export interface WorkspaceWriteAuthorityPreparationInput {
  readonly phase: 'prepare';
  readonly policyVersion: 'workspace-write-authority-v1';
  readonly requestRefId: string;
  readonly principal: {
    readonly teamId: string;
    readonly userId: string;
  };
  readonly operation: 'workspace_edit_plan';
  readonly candidateRoot?: string;
  readonly observedAt: number;
}

export interface WorkspaceWriteRootVerificationSnapshot {
  readonly canonicalRoot: string;
  readonly rootVerificationRef: string;
  readonly rootRevision: string;
  readonly issuedAt: number;
  readonly observedAt: number;
  readonly expiresAt: number;
}

export interface WorkspaceWriteAuthorityLifecycleSnapshot {
  readonly authorityRevision: string;
  readonly revocationRevision: string;
  readonly cancellationRevision: string;
  readonly consumptionRevision: string;
  readonly issuedAt: number;
  readonly observedAt: number;
  readonly expiresAt: number;
  readonly revocationState: WorkspaceWriteAuthorityRevocationState;
  readonly cancellationState: WorkspaceWriteAuthorityCancellationState;
  readonly consumptionState: WorkspaceWriteAuthorityConsumptionState;
}

export type WorkspaceWriteAuthorityPreparationResult =
  | {
      readonly phase: 'prepare';
      readonly status: 'unavailable';
      readonly policyVersion: 'workspace-write-authority-v1';
      readonly requestRefId: string;
      readonly operation: 'workspace_edit_plan';
      readonly observedAt: number;
      readonly reasonCode: WorkspaceWriteAuthorityReasonCode;
    }
  | {
      readonly phase: 'prepare';
      readonly status: 'verified_read_only';
      readonly policyVersion: 'workspace-write-authority-v1';
      readonly requestRefId: string;
      readonly operation: 'workspace_edit_plan';
      readonly root: WorkspaceWriteRootVerificationSnapshot;
      readonly evidenceRefs: readonly string[];
      readonly reasonCode: WorkspaceWriteAuthorityReasonCode;
    }
  | {
      readonly phase: 'prepare';
      readonly status: 'authorized';
      readonly policyVersion: 'workspace-write-authority-v1';
      readonly requestRefId: string;
      readonly operation: 'workspace_edit_plan';
      readonly root: WorkspaceWriteRootVerificationSnapshot;
      readonly authority: WorkspaceWriteAuthorityLifecycleSnapshot;
      readonly authorizationRef: string;
      readonly requestRunBindingRef: string;
      readonly evidenceRefs: readonly string[];
    };

export interface WorkspaceWriteAuthorityRunBindingInput {
  readonly phase: 'bind_run';
  readonly policyVersion: 'workspace-write-authority-v1';
  readonly requestRefId: string;
  readonly operation: 'workspace_edit_plan';
  readonly authorizationRef: string;
  readonly requestRunBindingRef: string;
  readonly orchestratorRunId: string;
  readonly observedAt: number;
}

export type WorkspaceWriteAuthorityRunBindingResult =
  | {
      readonly phase: 'bind_run';
      readonly status: 'unavailable';
      readonly reasonCode: WorkspaceWriteAuthorityReasonCode;
      readonly observedAt: number;
    }
  | {
      readonly phase: 'bind_run';
      readonly status: 'bound';
      readonly requestRefId: string;
      readonly operation: 'workspace_edit_plan';
      readonly authorizationRef: string;
      readonly requestRunBindingRef: string;
      readonly runBindingRef: string;
      readonly orchestratorRunId: string;
      readonly authorityRevision: string;
      readonly revocationRevision: string;
      readonly cancellationRevision: string;
      readonly consumptionRevision: string;
      readonly observedAt: number;
      readonly expiresAt: number;
    };

export interface WorkspaceWriteAuthorityConsumptionInput {
  readonly phase: 'consume';
  readonly policyVersion: 'workspace-write-authority-v1';
  readonly requestRefId: string;
  readonly operation: 'workspace_edit_plan';
  readonly authorizationRef: string;
  readonly requestRunBindingRef: string;
  readonly runBindingRef: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly settledApprovalRef: string;
  readonly observedAt: number;
}

export type WorkspaceWriteAuthorityConsumptionResult =
  | {
      readonly phase: 'consume';
      readonly status: 'unavailable';
      readonly reasonCode: WorkspaceWriteAuthorityReasonCode;
      readonly observedAt: number;
    }
  | {
      readonly phase: 'consume';
      readonly status: 'consumed';
      readonly authorizationRef: string;
      readonly runBindingRef: string;
      readonly consumptionRef: string;
      readonly consumptionRevision: string;
      readonly observedAt: number;
    };
