import type { TeamRoleDto } from '../security-http.contracts.js';

export interface SecurityTeamMembership {
  readonly principalId: string;
  readonly displayName: string;
  readonly role: TeamRoleDto;
}

export interface SecurityTeamRecord {
  readonly teamId: string;
  readonly projectIds: readonly string[];
  readonly memberships: readonly SecurityTeamMembership[];
}

export interface TeamSecurityDirectory {
  listTeams(): Promise<readonly SecurityTeamRecord[]>;
}
