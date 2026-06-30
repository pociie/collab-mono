export type MemberRoleDtoValue = 'owner' | 'member' | 'observer';

export interface TeamMemberSummaryDto {
  userId: string;
  displayName: string;
  title?: string;
  role: MemberRoleDtoValue;
  activeMissionCount: number;
  completedMissionCount: number;
  initials?: string;
  color?: string;
  assignedDays?: number;
  capacityDays?: number;
}

export interface ProjectSummaryDto {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'archived';
  repositoryCount: number;
  activeAgentCount: number;
  activeWorkAreaCount: number;
}

export interface TeamDashboardSummaryDto {
  teamId: string;
  members: TeamMemberSummaryDto[];
  projects: ProjectSummaryDto[];
}

// ── Validation ────────────────────────────────────────────────────────────────

const MEMBER_ROLES = new Set<MemberRoleDtoValue>(['owner', 'member', 'observer']);
const PROJECT_STATUSES = new Set(['active', 'archived']);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function requireString(r: Record<string, unknown>, key: string, ctx: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new TypeError(`${ctx}.${key} must be a string`);
  return v;
}

function optionalString(r: Record<string, unknown>, key: string): string | undefined {
  const v = r[key];
  return typeof v === 'string' ? v : undefined;
}

function requireNumber(r: Record<string, unknown>, key: string, ctx: string): number {
  const v = r[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new TypeError(`${ctx}.${key} must be a finite number`);
  }
  return v;
}

function optionalNumber(r: Record<string, unknown>, key: string): number | undefined {
  const v = r[key];
  if (v === undefined) return undefined;
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new TypeError(`${key} must be a finite number when provided`);
  }
  return v;
}

function parseMember(v: unknown, i: number): TeamMemberSummaryDto {
  const ctx = `TeamDashboardSummaryDto.members[${i}]`;
  if (!isRecord(v)) throw new TypeError(`${ctx} must be an object`);
  const role = requireString(v, 'role', ctx);
  if (!MEMBER_ROLES.has(role as MemberRoleDtoValue)) {
    throw new TypeError(`${ctx}.role is not supported`);
  }
  return {
    userId:                requireString(v, 'userId', ctx),
    displayName:           requireString(v, 'displayName', ctx),
    title:                 optionalString(v, 'title'),
    role:                  role as MemberRoleDtoValue,
    activeMissionCount:    requireNumber(v, 'activeMissionCount', ctx),
    completedMissionCount: requireNumber(v, 'completedMissionCount', ctx),
    initials:                optionalString(v, 'initials'),
    color:                   optionalString(v, 'color'),
    assignedDays:            optionalNumber(v, 'assignedDays'),
    capacityDays:            optionalNumber(v, 'capacityDays'),
  };
}

function parseProject(v: unknown, i: number): ProjectSummaryDto {
  const ctx = `TeamDashboardSummaryDto.projects[${i}]`;
  if (!isRecord(v)) throw new TypeError(`${ctx} must be an object`);
  const status = requireString(v, 'status', ctx);
  if (!PROJECT_STATUSES.has(status)) throw new TypeError(`${ctx}.status is not supported`);
  return {
    id:                  requireString(v, 'id', ctx),
    name:                requireString(v, 'name', ctx),
    description:         optionalString(v, 'description'),
    color:               optionalString(v, 'color'),
    status:              status as 'active' | 'archived',
    repositoryCount:     requireNumber(v, 'repositoryCount', ctx),
    activeAgentCount:    requireNumber(v, 'activeAgentCount', ctx),
    activeWorkAreaCount: requireNumber(v, 'activeWorkAreaCount', ctx),
  };
}

export function parseTeamDashboardSummary(v: unknown): TeamDashboardSummaryDto {
  const ctx = 'TeamDashboardSummaryDto';
  if (!isRecord(v)) throw new TypeError(`${ctx} must be an object`);
  if (!Array.isArray(v.members))  throw new TypeError(`${ctx}.members must be an array`);
  if (!Array.isArray(v.projects)) throw new TypeError(`${ctx}.projects must be an array`);
  return {
    teamId:   requireString(v, 'teamId', ctx),
    members:  v.members.map(parseMember),
    projects: v.projects.map(parseProject),
  };
}
