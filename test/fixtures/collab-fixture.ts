/**
 * Provider-neutral fixture types — Phase 1 item 9 (SSD-9)
 *
 * These types describe the canonical fixture data used to seed both
 * Obsidian and Notion storage. The seed writer for each provider
 * converts this format into the appropriate storage representation.
 *
 * Required scenario coverage per plan section 7:
 *   - Multiple teams
 *   - Multiple projects per team
 *   - Different active WorkAreas per project
 *   - User personal settings per team/project
 *   - Active and archived WorkAreas
 *   - Documents per WorkArea with varying due dates
 *   - Documents with 0 and N missions
 *   - Documents with Goals and Workflows
 *   - Archived documents
 *
 * Invalid fixtures (for diagnostic testing) are kept in a separate
 * CollabInvalidFixture structure — never mixed with valid seeds.
 */

// ── Team & User fixtures ──────────────────────────────────────────────────────

export interface FixtureUser {
  userId: string;
  displayName: string;
}

export interface FixtureMembership {
  userId: string;
  role: 'owner' | 'member' | 'observer';
}

export interface FixtureWorkArea {
  workAreaId: string;
  label: string;
  description?: string;
  color?: string;
  order?: number;
  active: boolean;
}

export interface FixtureProject {
  projectId: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'archived';
  workAreas: FixtureWorkArea[];
}

export interface FixtureTeam {
  teamId: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  status: 'active' | 'archived';
  members: FixtureMembership[];
  projects: FixtureProject[];
}

export interface FixturePersonalSettings {
  userId: string;
  teamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
}

// ── Document fixtures ─────────────────────────────────────────────────────────

export interface FixtureMissionCandidate {
  anchorId: string;
  text: string;
}

export interface FixtureMission {
  missionId: string;
  title: string;
  assigneeUserId?: string;
  status: 'pending' | 'active' | 'completed' | 'rejected';
  estimatedDays?: number;
  dueDate?: string;
  goalId?: string;
}

export interface FixtureGoal {
  goalId: string;
  title: string;
  description?: string;
}

export interface FixtureDocument {
  slug: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId: string;
  dueDate: string;
  status: 'draft' | 'active' | 'archived';
  bodyFormat?: string;
  body?: string;
  missions?: FixtureMission[];
  goals?: FixtureGoal[];
  candidates?: FixtureMissionCandidate[];
}

// ── Top-level fixture container ───────────────────────────────────────────────

export interface CollabFixture {
  users: FixtureUser[];
  teams: FixtureTeam[];
  personalSettings: FixturePersonalSettings[];
  documents: FixtureDocument[];
}

// ── Invalid fixture types (diagnostic test coverage) ─────────────────────────

export type InvalidDocumentReason =
  | 'missing_work_area_id'
  | 'missing_project_id'
  | 'project_team_mismatch'
  | 'missing_due_date'
  | 'invalid_due_date_format'
  | 'project_folder_mismatch'
  | 'work_area_folder_mismatch'
  | 'multiple_sidecars'
  | 'duplicate_doc_id'
  | 'corrupted_yaml';

export interface InvalidFixtureDocument {
  reason: InvalidDocumentReason;
  slug: string;
  teamId?: string;
  projectId?: string;
  workAreaId?: string;
  dueDate?: string;
  pathOverride?: { projectId?: string; workAreaId?: string };
}

export interface CollabInvalidFixture {
  documents: InvalidFixtureDocument[];
}
