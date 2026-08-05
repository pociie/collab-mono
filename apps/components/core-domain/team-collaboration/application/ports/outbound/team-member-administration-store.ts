import type { TeamMemberAdministrationSnapshot } from '../inbound/team-member-administration.js';
import type { MemberRole } from '../../../domain/team/team-role.js';

export type TeamMemberAdministrationStoreFailureCode = 'conflict' | 'unavailable';

export class TeamMemberAdministrationStoreError extends Error {
  constructor(readonly failureCode: TeamMemberAdministrationStoreFailureCode) {
    super(failureCode);
    this.name = 'TeamMemberAdministrationStoreError';
  }
}

export interface TeamMemberAdministrationStore {
  readTeam(teamId: string): Promise<TeamMemberAdministrationSnapshot | undefined>;
  updateRole(teamId: string, userId: string, role: MemberRole): Promise<void>;
  removeMember(teamId: string, userId: string): Promise<void>;
}
