import type { TeamInvitation, TeamInvitationStatus } from '../../../domain/invitation/index.js';
import type { MemberRole, TeamStatus } from '../../../domain/team/team-role.js';
import type { ProjectStatus } from '../../../domain/project/project-status.js';

export interface TeamDirectoryUserRecord {
  readonly userId: string;
  readonly displayName: string;
}

export interface TeamDirectoryTeamRecord {
  readonly teamId: string;
  readonly name: string;
  readonly handle: string;
  readonly color?: string;
  readonly language?: string;
  readonly status: TeamStatus;
}

export interface TeamDirectoryMembershipRecord {
  readonly teamId: string;
  readonly userId: string;
  readonly role: MemberRole;
  readonly title?: string;
  readonly enrolledAt: Date;
}

export interface TeamDirectoryProjectRecord {
  readonly projectId: string;
  readonly teamId: string;
  readonly name: string;
  readonly description?: string;
  readonly color?: string;
  readonly status: ProjectStatus;
  readonly activeWorkAreaIds: readonly string[];
}

export interface TeamDirectoryWorkAreaRecord {
  readonly workAreaId: string;
  readonly label: string;
  readonly description?: string;
  readonly color?: string;
  readonly order?: number;
}

export type TeamDirectoryFileKey =
  | 'users'
  | 'teams'
  | 'memberships'
  | 'projects'
  | 'personal-settings'
  | 'work-areas'
  | 'agents';

export type TeamDirectoryEntityKind = 'user' | 'team' | 'membership' | 'project' | 'work-area';

export type TeamDirectoryReconciliationFailureCode =
  | 'not_found'
  | 'unauthorized'
  | 'read_only'
  | 'conflict'
  | 'unavailable'
  | 'invalid_response'
  | 'unsupported_transport'
  | 'malformed'
  | 'unknown_version'
  | 'duplicate_id'
  | 'identity_conflict';

export type TeamDirectoryReconciliationBlocker = 'atomic_create_if_absent_unproven';

export interface TeamDirectoryEntityReceipt {
  readonly kind: TeamDirectoryEntityKind;
  readonly stableId: string;
  readonly status: 'created' | 'updated' | 'matched' | 'conflict' | 'pending' | 'failed';
  readonly retryable: boolean;
  readonly failureCode?: TeamDirectoryReconciliationFailureCode;
}

export interface TeamDirectoryFileReceipt {
  readonly file: TeamDirectoryFileKey;
  readonly status: 'pending' | 'matched' | 'updated' | 'stopped' | 'failed' | 'conflict';
  readonly revision?: string;
  readonly retryable: boolean;
  readonly failureCode?: TeamDirectoryReconciliationFailureCode;
  readonly blocker?: TeamDirectoryReconciliationBlocker;
  readonly entities: readonly TeamDirectoryEntityReceipt[];
}

export interface TeamDirectoryReconciliationRequest {
  readonly users?: readonly TeamDirectoryUserRecord[];
  readonly teams?: readonly TeamDirectoryTeamRecord[];
  readonly memberships?: readonly TeamDirectoryMembershipRecord[];
  readonly projects?: readonly TeamDirectoryProjectRecord[];
  readonly workAreas?: readonly TeamDirectoryWorkAreaRecord[];
}

export interface TeamDirectoryReconciliationReceipt {
  readonly status: 'succeeded' | 'partial' | 'stopped' | 'failed' | 'conflict';
  readonly retryable: boolean;
  readonly blocker?: TeamDirectoryReconciliationBlocker;
  readonly files: readonly TeamDirectoryFileReceipt[];
}

/**
 * Every upsert is idempotent by the stable identifier named in the method.
 * Implementations replace the record for that identifier rather than append a
 * duplicate.
 */
export interface TeamUserDirectory {
  findUserById(userId: string): Promise<TeamDirectoryUserRecord | undefined>;
  upsertUser(record: TeamDirectoryUserRecord): Promise<TeamDirectoryUserRecord>;
}

export interface TeamRecordDirectory {
  findTeamById(teamId: string): Promise<TeamDirectoryTeamRecord | undefined>;
  upsertTeam(record: TeamDirectoryTeamRecord): Promise<TeamDirectoryTeamRecord>;
}

export interface TeamMembershipDirectory {
  findMembership(
    teamId: string,
    userId: string,
  ): Promise<TeamDirectoryMembershipRecord | undefined>;
  upsertMembership(record: TeamDirectoryMembershipRecord): Promise<TeamDirectoryMembershipRecord>;
}

export interface TeamProjectDirectory {
  findProjectById(projectId: string): Promise<TeamDirectoryProjectRecord | undefined>;
  upsertProject(record: TeamDirectoryProjectRecord): Promise<TeamDirectoryProjectRecord>;
}

export interface TeamWorkAreaDirectory {
  findWorkAreaById(workAreaId: string): Promise<TeamDirectoryWorkAreaRecord | undefined>;
  upsertWorkArea(record: TeamDirectoryWorkAreaRecord): Promise<TeamDirectoryWorkAreaRecord>;
}

export interface TeamDirectoryReconciler {
  reconcileDirectory(
    request: TeamDirectoryReconciliationRequest,
  ): Promise<TeamDirectoryReconciliationReceipt>;
}

export interface TeamInvitationDirectory {
  findInvitationById(inviteId: string): Promise<TeamInvitation | undefined>;
  findInvitationsByStatus(status: TeamInvitationStatus): Promise<readonly TeamInvitation[]>;
  upsertInvitation(invitation: TeamInvitation): Promise<TeamInvitation>;
}

export interface TeamDirectoryCollaborations {
  readonly users: TeamUserDirectory;
  readonly teams: TeamRecordDirectory;
  readonly memberships: TeamMembershipDirectory;
  readonly projects: TeamProjectDirectory;
  readonly workAreas: TeamWorkAreaDirectory;
  readonly invitations: TeamInvitationDirectory;
}
