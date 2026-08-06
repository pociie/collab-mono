import type { MemberRole } from '../../../domain/team/team-role.js';

export interface TeamMemberAdministrationMember {
  readonly userId: string;
  readonly displayName: string;
  readonly title?: string;
  readonly role: MemberRole;
  readonly enrolledAt: Date;
}

export interface TeamMemberAdministrationSnapshot {
  readonly teamId: string;
  readonly members: readonly TeamMemberAdministrationMember[];
}

export type TeamMemberAdministrationFailureCode =
  | 'invalid-input'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'unavailable';

export type TeamMemberAdministrationResult =
  | { readonly ok: true; readonly team: TeamMemberAdministrationSnapshot }
  | { readonly ok: false; readonly failureCode: TeamMemberAdministrationFailureCode };

export interface TeamMemberAdministration {
  list(input: {
    readonly teamId: string;
    readonly actorId: string;
  }): Promise<TeamMemberAdministrationResult>;
  changeRole(input: {
    readonly teamId: string;
    readonly actorId: string;
    readonly userId: string;
    readonly role: MemberRole;
  }): Promise<TeamMemberAdministrationResult>;
  remove(input: {
    readonly teamId: string;
    readonly actorId: string;
    readonly userId: string;
  }): Promise<TeamMemberAdministrationResult>;
}
