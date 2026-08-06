export type ReadyAccessModeDto = 'invitation' | 'dev-picker';

export type BootstrapStatusDto =
  | { readonly state: 'uninitialized' }
  | { readonly state: 'configuring'; readonly resumable: boolean }
  | { readonly state: 'ready'; readonly accessMode: ReadyAccessModeDto }
  | { readonly state: 'storage-error'; readonly retryable: boolean };

export type SetupStepStateDto = 'not-started' | 'pending' | 'succeeded' | 'failed';

export type SafeBootstrapFailureCodeDto =
  | 'unavailable'
  | 'conflict'
  | 'read-only'
  | 'invalid-schema'
  | 'cleanup-required'
  | 'internal';

export interface SetupFailureDto {
  readonly step: 'team-storage' | 'workspace-storage' | 'first-directory';
  readonly code: SafeBootstrapFailureCodeDto;
  readonly retryable: boolean;
  readonly reconciliationRequired: boolean;
  readonly correlationId: string;
}

export interface SetupProgressDto {
  readonly state: 'configuring';
  readonly route: 'storage' | 'team' | 'review';
  readonly storage: {
    readonly provider?: 'notion' | 'obsidian';
    readonly configured: boolean;
    readonly test: SetupStepStateDto;
    readonly provision: SetupStepStateDto;
  };
  readonly failure?: SetupFailureDto;
  readonly operation?: BootstrapOperationProgressDto;
}

export type TeamRoleDto = 'owner' | 'member' | 'observer';
export type SystemCapabilityDto = 'storage:manage';
export type TeamCapabilityDto = 'team:members:manage' | 'team:invitations:manage';

export interface AuthUserDto {
  readonly userId: string;
  readonly displayName: string;
  readonly activeTeamIds: readonly string[];
}

export type AuthSessionDto =
  | { readonly authenticated: false }
  | {
      readonly authenticated: true;
      readonly user: AuthUserDto;
      readonly memberships: readonly {
        readonly teamId: string;
        readonly role: TeamRoleDto;
        readonly projectIds: readonly string[];
      }[];
      readonly capabilities: {
        readonly system: readonly SystemCapabilityDto[];
        readonly teams: readonly {
          readonly teamId: string;
          readonly values: readonly TeamCapabilityDto[];
        }[];
      };
      readonly expiresAt: string;
    };

export interface BootstrapCompletionDto {
  readonly session: Extract<AuthSessionDto, { readonly authenticated: true }>;
  /**
   * One-time recovery material. It is returned only by the successful
   * completion exchange and must not be cached or restored into later DTOs.
   */
  readonly recoveryCode: string;
}

export interface StorageHealthDto {
  readonly state: 'healthy' | 'degraded' | 'unavailable';
  readonly provider?: 'notion' | 'obsidian';
  readonly configured: boolean;
  readonly retryable?: boolean;
}

export interface StorageAdministrationDto extends StorageHealthDto {
  readonly configurationRevision?: number;
  readonly resource?: {
    readonly kind: 'notion-parent' | 'notion-database' | 'obsidian-vault';
    readonly resourceId: string;
  };
  readonly credentialStored: boolean;
}

export interface SafeErrorDto {
  readonly code:
    | 'request.invalid'
    | 'auth.unauthenticated'
    | 'auth.forbidden'
    | 'resource.not-found'
    | 'internal-service.unauthorized'
    | 'bootstrap.token-rejected'
    | 'bootstrap.setup-expired'
    | 'bootstrap.phase-conflict'
    | 'invitation.conflict'
    | 'member.conflict'
    | 'invitation.redeem-failed'
    | 'storage.unavailable'
    | 'internal.unavailable';
  readonly retryable: boolean;
  readonly correlationId: string;
}

export interface BootstrapUnlockRequestDto {
  readonly bootstrapToken?: string;
}

export interface CompleteBootstrapRequestDto {
  readonly operationId?: string;
  readonly expectedRevision?: number;
}

export interface ResumeBootstrapOperationRequestDto {
  readonly operationId?: string;
  readonly expectedRevision?: number;
}

export interface BootstrapDirectoryRequestDto {
  readonly idempotencyKey?: string;
  readonly principalId?: string;
  readonly principalDisplayName?: string;
  readonly teamId?: string;
  readonly teamName?: string;
  readonly teamHandle?: string;
  readonly projectId?: string;
  readonly projectName?: string;
  readonly workAreaIds?: readonly string[];
}

export interface BootstrapStorageTestRequestDto {
  readonly provider?: 'notion' | 'obsidian';
  readonly credential?: string;
  readonly endpointOrigin?: string;
  readonly resourceKind?: 'notion-parent' | 'notion-database' | 'obsidian-vault';
  readonly resourceId?: string;
}

export interface BootstrapOperationProgressDto {
  readonly operationId: string;
  readonly revision: number;
  readonly state: 'prepared' | 'failed';
  readonly steps: {
    readonly teamStorage: SetupStepStateDto;
    readonly workspaceStorage: SetupStepStateDto;
    readonly firstDirectory: SetupStepStateDto;
  };
  readonly summary: {
    readonly principalDisplayName: string;
    readonly teamName: string;
    readonly projectName: string;
  };
  readonly failure?: SetupFailureDto;
}

export interface DevPickerLoginRequestDto {
  readonly userId?: string;
}

export type InvitationRoleDto = 'member' | 'observer';
export type InvitationStatusDto = 'pending' | 'redeeming' | 'redeemed' | 'revoked' | 'expired';
export type InvitationOwnerActionDto = 'rotate' | 'revoke' | 'recover' | 'reissue';

export interface TeamInvitationAdministrationItemDto {
  readonly inviteId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly title?: string;
  readonly role: InvitationRoleDto;
  readonly status: InvitationStatusDto;
  readonly expiresAt: string;
  readonly createdAt: string;
  readonly revision: number;
  readonly allowedActions: readonly InvitationOwnerActionDto[];
  readonly reconciliation?: {
    readonly state: 'in-progress' | 'stuck' | 'manual-review';
    readonly retryable: boolean;
  };
}

export interface TeamInvitationsAdministrationDto {
  readonly teamId: string;
  readonly evaluatedAt: string;
  readonly items: readonly TeamInvitationAdministrationItemDto[];
  readonly nextCursor?: string;
}

export interface TeamMemberAdministrationItemDto {
  readonly userId: string;
  readonly displayName: string;
  readonly title?: string;
  readonly role: TeamRoleDto;
  readonly allowedRoleTransitions: readonly TeamRoleDto[];
  readonly canRemove: boolean;
}

export interface TeamMembersAdministrationDto {
  readonly teamId: string;
  readonly members: readonly TeamMemberAdministrationItemDto[];
}

export interface ChangeMemberRoleRequestDto {
  readonly role?: TeamRoleDto;
}

export interface IssueInvitationRequestDto {
  readonly prospectiveUserId?: string;
  readonly displayName?: string;
  readonly title?: string;
  readonly role?: InvitationRoleDto;
}

export interface RevisionGuardDto {
  readonly expectedRevision?: number;
}

export interface OneTimeInvitationCodeDto {
  readonly invitation: TeamInvitationAdministrationItemDto;
  /**
   * One-time plaintext. It must bypass caches, logs, URLs, and later reads.
   */
  readonly code: string;
}

export interface InvitationRecoveryResultDto {
  readonly invitation: TeamInvitationAdministrationItemDto;
  readonly membershipChanged: boolean;
  readonly outcome: 'resolved' | 'still-reconciling' | 'manual-review';
}

export interface RedeemInvitationRequestDto {
  readonly code?: string;
}

export interface RedeemInvitationAcceptedDto {
  readonly outcome: 'accepted';
}

export interface PublicInvitationFailureDto {
  readonly code: 'invitation.redeem-failed';
  readonly retryable: true;
  readonly correlationId: string;
}
