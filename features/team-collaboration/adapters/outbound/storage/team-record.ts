import type {
  ProjectSummaryDto,
  TeamMemberSummaryDto,
  TeamPresenceDto,
  WorkAreaDto,
} from '@collab/team-contracts';
import type { CollabProject, CollabTeamMembership } from './team-contracts.js';

export interface TeamStoreMember extends TeamMemberSummaryDto {
  initials: string;
  color: string;
  presence: TeamPresenceDto;
}

export interface TeamStoreRecord {
  id: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  role: string;
  members: TeamStoreMember[];
  projects: ProjectSummaryDto[];
  workAreas: WorkAreaDto[];
  /** Raw project data preserving teamId and activeWorkAreaIds for workspace context. Optional for adapters that pre-build TeamStoreRecord directly. */
  rawProjects?: CollabProject[];
  /** Raw membership data preserving teamId for workspace context. Optional for adapters that pre-build TeamStoreRecord directly. */
  rawMemberships?: CollabTeamMembership[];
}
