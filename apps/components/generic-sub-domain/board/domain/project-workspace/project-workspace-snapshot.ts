/**
 * ProjectWorkspaceSnapshotDto — Phase 6 hydration contract (SSD-14)
 *
 * Combined payload sent from the RSC/server layer to the client for
 * hydrateFromSnapshot. Workspace entities (documents, missions) come from
 * the Workspace service; team context (users, teams, memberships, projects,
 * work areas) is injected by the server layer from the Team service.
 *
 * All entities are normalized: display-computed values (initials, avatar color,
 * effectiveWorkAreaIds) are derived by selectors in the client store, not stored here.
 */

// ── Team context entities ─────────────────────────────────────────────────────

export interface UserSnapshotDto {
  userId: string;
  displayName: string;
}

export interface TeamSnapshotDto {
  teamId: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  status: 'active' | 'archived';
}

export type MembershipRoleDto = 'owner' | 'member' | 'observer';

export interface MembershipSnapshotDto {
  teamId: string;
  userId: string;
  role: MembershipRoleDto;
}

export interface ProjectSnapshotDto {
  projectId: string;
  teamId: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'archived';
  activeWorkAreaIds: string[];
}

export interface WorkAreaSnapshotDto {
  workAreaId: string;
  label: string;
  color?: string;
  description?: string;
  order?: number;
}

// ── Personal context ──────────────────────────────────────────────────────────

export interface PersonalContextSnapshotDto {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  /** IDs from team work-area catalog that the user has assigned to themselves. */
  assignedWorkAreaIds: string[];
  role?: string;
  /** Maps slot ID → active plugin IDs. Managed by server Personal Settings. */
  slotPluginMap: Record<string, string[]>;
}

// ── Workspace entities ────────────────────────────────────────────────────────

export type WorkspaceSyncDiagnosticCode =
  | 'document.missing_sidecar'
  | 'document.project_folder_mismatch'
  | 'document.invalid_due_date'
  | 'document.missing_required_field';

export interface WorkspaceSyncDiagnosticDto {
  code: WorkspaceSyncDiagnosticCode;
  path: string;
  detail?: string;
}

export interface WorkspaceDocumentSnapshotDto {
  id: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId: string;
  dueDate: string;
  source: 'obsidian' | 'notion' | 'none';
  icon?: string;
  candidateCount: number;
  /** Block IDs (anchor IDs) within this document that are mission extraction candidates. */
  candidateAnchorIds: string[];
  active: boolean;
}

export type MissionStatusDto = 'deployed' | 'active' | 'pending';

export type GoalStatusDto = 'planned' | 'executing' | 'decision_pending' | 'fulfilled' | 'rejected';

export type WorkspaceGoalArtifactKindDto =
  | 'document'
  | 'image'
  | 'code'
  | 'link'
  | 'diff'
  | 'test_case'
  | 'text';

export interface WorkspaceGoalArtifactSnapshotDto {
  id: string;
  kind: WorkspaceGoalArtifactKindDto;
  label: string;
  preview?: string;
  content?: string;
  ref?: string;
  source: 'mission_goal_agent';
  runId: string;
  evidence: string[];
  createdAt?: number;
}

export interface WorkspaceGoalSnapshotDto {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  order: number;
  status: GoalStatusDto;
  progress: number;
  /** Resolved userId if the Team service could match the assignee name. */
  assigneeId?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds: string[];
  source?: 'doc' | 'manual';
  fromDocId?: string;
  detail?: WorkspaceMissionDetailSnapshotDto;
  /** Runtime-projected, validated goal outputs. Absent on older snapshots. */
  artifacts?: WorkspaceGoalArtifactSnapshotDto[];
}

export interface WorkspaceMissionSnapshotDto {
  id: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId?: string;
  status: MissionStatusDto;
  source: 'doc' | 'manual';
  fromDocId?: string;
  reportId?: string;
  detail?: WorkspaceMissionDetailSnapshotDto;
  goals: WorkspaceGoalSnapshotDto[];
}

export interface WorkspaceMissionDetailSnapshotDto {
  purpose?: string;
  deliverable?: string;
  dependencies?: string;
  completionCriteria?: string;
  validation?: string;
  stopConditions?: string;
}

// ── Combined hydration DTO ────────────────────────────────────────────────────

export interface ProjectWorkspaceSnapshotDto {
  // Sync metadata
  revision: string;
  source: 'obsidian' | 'notion';
  syncedAt: string;
  diagnostics?: WorkspaceSyncDiagnosticDto[];

  // Workspace content (from Workspace service)
  documents: WorkspaceDocumentSnapshotDto[];
  missions: WorkspaceMissionSnapshotDto[];
  /** ID of the document active in the current session; undefined means auto-select. */
  activeDocumentId?: string;

  // Team context (injected at the RSC / server composition layer)
  users: UserSnapshotDto[];
  teams: TeamSnapshotDto[];
  memberships: MembershipSnapshotDto[];
  projects: ProjectSnapshotDto[];
  workAreas: WorkAreaSnapshotDto[];

  // Personal context
  personalContext: PersonalContextSnapshotDto;
}

// ── Parser ────────────────────────────────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(obj: Record<string, unknown>, key: string, ctx: string): string {
  const v = obj[key];
  if (typeof v !== 'string') throw new TypeError(`${ctx}.${key} must be a string`);
  return v;
}

function optionalString(
  obj: Record<string, unknown>,
  key: string,
  ctx: string,
): string | undefined {
  const v = obj[key];
  if (v === undefined) return undefined;
  if (typeof v !== 'string') throw new TypeError(`${ctx}.${key} must be a string when present`);
  return v;
}

function requireNumber(obj: Record<string, unknown>, key: string, ctx: string): number {
  const v = obj[key];
  if (typeof v !== 'number' || !Number.isFinite(v))
    throw new TypeError(`${ctx}.${key} must be a finite number`);
  return v;
}

function requireBool(obj: Record<string, unknown>, key: string, ctx: string): boolean {
  const v = obj[key];
  if (typeof v !== 'boolean') throw new TypeError(`${ctx}.${key} must be a boolean`);
  return v;
}

function requireStringArray(obj: Record<string, unknown>, key: string, ctx: string): string[] {
  const v = obj[key];
  if (!Array.isArray(v) || !v.every(x => typeof x === 'string'))
    throw new TypeError(`${ctx}.${key} must be a string[]`);
  return v;
}

function requireArray<T>(
  obj: Record<string, unknown>,
  key: string,
  ctx: string,
  parse: (item: unknown, i: number) => T,
): T[] {
  const v = obj[key];
  if (!Array.isArray(v)) throw new TypeError(`${ctx}.${key} must be an array`);
  return v.map(parse);
}

function optionalArray<T>(
  obj: Record<string, unknown>,
  key: string,
  ctx: string,
  parse: (item: unknown, i: number) => T,
): T[] | undefined {
  const v = obj[key];
  if (v === undefined) return undefined;
  if (!Array.isArray(v)) throw new TypeError(`${ctx}.${key} must be an array when present`);
  return v.map(parse);
}

function parseUserSnapshot(value: unknown, i: number): UserSnapshotDto {
  const ctx = `users[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  return {
    userId: requireString(value, 'userId', ctx),
    displayName: requireString(value, 'displayName', ctx),
  };
}

function parseTeamSnapshot(value: unknown, i: number): TeamSnapshotDto {
  const ctx = `teams[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const status = requireString(value, 'status', ctx);
  if (status !== 'active' && status !== 'archived')
    throw new TypeError(`${ctx}.status must be active|archived`);
  return {
    teamId: requireString(value, 'teamId', ctx),
    name: requireString(value, 'name', ctx),
    short: requireString(value, 'short', ctx),
    accent: requireString(value, 'accent', ctx),
    language: requireString(value, 'language', ctx),
    status,
  };
}

function parseMembershipSnapshot(value: unknown, i: number): MembershipSnapshotDto {
  const ctx = `memberships[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const role = requireString(value, 'role', ctx);
  if (role !== 'owner' && role !== 'member' && role !== 'observer')
    throw new TypeError(`${ctx}.role must be owner|member|observer`);
  return {
    teamId: requireString(value, 'teamId', ctx),
    userId: requireString(value, 'userId', ctx),
    role: role as MembershipRoleDto,
  };
}

function parseProjectSnapshot(value: unknown, i: number): ProjectSnapshotDto {
  const ctx = `projects[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const status = requireString(value, 'status', ctx);
  if (status !== 'active' && status !== 'archived')
    throw new TypeError(`${ctx}.status must be active|archived`);
  return {
    projectId: requireString(value, 'projectId', ctx),
    teamId: requireString(value, 'teamId', ctx),
    name: requireString(value, 'name', ctx),
    description: optionalString(value, 'description', ctx),
    color: optionalString(value, 'color', ctx),
    status,
    activeWorkAreaIds: requireStringArray(value, 'activeWorkAreaIds', ctx),
  };
}

function parseWorkAreaSnapshot(value: unknown, i: number): WorkAreaSnapshotDto {
  const ctx = `workAreas[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const order = value['order'];
  return {
    workAreaId: requireString(value, 'workAreaId', ctx),
    label: requireString(value, 'label', ctx),
    color: optionalString(value, 'color', ctx),
    description: optionalString(value, 'description', ctx),
    order: typeof order === 'number' && Number.isFinite(order) ? order : undefined,
  };
}

function parsePersonalContext(value: unknown): PersonalContextSnapshotDto {
  const ctx = 'personalContext';
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  return {
    userId: requireString(value, 'userId', ctx),
    activeTeamId: requireString(value, 'activeTeamId', ctx),
    activeProjectId: requireString(value, 'activeProjectId', ctx),
    assignedWorkAreaIds: requireStringArray(value, 'assignedWorkAreaIds', ctx),
    role: optionalString(value, 'role', ctx),
    slotPluginMap: (() => {
      const raw = value['slotPluginMap'];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
      const out: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
        if (Array.isArray(v)) out[k] = v.filter((e): e is string => typeof e === 'string');
      }
      return out;
    })(),
  };
}

const DIAGNOSTIC_CODES = new Set<WorkspaceSyncDiagnosticCode>([
  'document.missing_sidecar',
  'document.project_folder_mismatch',
  'document.invalid_due_date',
  'document.missing_required_field',
]);

function parseDiagnostic(value: unknown, i: number): WorkspaceSyncDiagnosticDto {
  const ctx = `diagnostics[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const code = requireString(value, 'code', ctx);
  if (!DIAGNOSTIC_CODES.has(code as WorkspaceSyncDiagnosticCode))
    throw new TypeError(`${ctx}.code is not a known diagnostic code`);
  return {
    code: code as WorkspaceSyncDiagnosticCode,
    path: requireString(value, 'path', ctx),
    detail: optionalString(value, 'detail', ctx),
  };
}

function parseDocumentSnapshot(value: unknown, i: number): WorkspaceDocumentSnapshotDto {
  const ctx = `documents[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const src = requireString(value, 'source', ctx);
  if (src !== 'obsidian' && src !== 'notion')
    throw new TypeError(`${ctx}.source must be obsidian|notion`);
  return {
    id: requireString(value, 'id', ctx),
    title: requireString(value, 'title', ctx),
    teamId: requireString(value, 'teamId', ctx),
    projectId: requireString(value, 'projectId', ctx),
    workAreaId: requireString(value, 'workAreaId', ctx),
    dueDate: requireString(value, 'dueDate', ctx),
    source: src,
    icon: optionalString(value, 'icon', ctx),
    candidateCount: requireNumber(value, 'candidateCount', ctx),
    candidateAnchorIds: Array.isArray(value['candidateAnchorIds'])
      ? (value['candidateAnchorIds'] as unknown[]).filter((v): v is string => typeof v === 'string')
      : [],
    active: requireBool(value, 'active', ctx),
  };
}

const GOAL_STATUSES = new Set<GoalStatusDto>([
  'planned',
  'executing',
  'decision_pending',
  'fulfilled',
  'rejected',
]);

const GOAL_ARTIFACT_KINDS = new Set<WorkspaceGoalArtifactKindDto>([
  'document',
  'image',
  'code',
  'link',
  'diff',
  'test_case',
  'text',
]);

function parseGoalArtifactSnapshot(
  value: unknown,
  artifactIndex: number,
  goalContext: string,
): WorkspaceGoalArtifactSnapshotDto {
  const ctx = `${goalContext}.artifacts[${artifactIndex}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const kind = requireString(value, 'kind', ctx);
  if (!GOAL_ARTIFACT_KINDS.has(kind as WorkspaceGoalArtifactKindDto)) {
    throw new TypeError(`${ctx}.kind is not a known goal artifact kind`);
  }
  const source = requireString(value, 'source', ctx);
  if (source !== 'mission_goal_agent') {
    throw new TypeError(`${ctx}.source must be mission_goal_agent`);
  }
  const createdAt = value['createdAt'];
  return {
    id: requireString(value, 'id', ctx),
    kind: kind as WorkspaceGoalArtifactKindDto,
    label: requireString(value, 'label', ctx),
    preview: optionalString(value, 'preview', ctx),
    content: optionalString(value, 'content', ctx),
    ref: optionalString(value, 'ref', ctx),
    source,
    runId: requireString(value, 'runId', ctx),
    evidence: requireStringArray(value, 'evidence', ctx),
    createdAt: typeof createdAt === 'number' && Number.isFinite(createdAt) ? createdAt : undefined,
  };
}

function parseGoalSnapshot(
  value: unknown,
  missionIdx: number,
  i: number,
): WorkspaceGoalSnapshotDto {
  const ctx = `missions[${missionIdx}].goals[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const status = requireString(value, 'status', ctx);
  if (!GOAL_STATUSES.has(status as GoalStatusDto))
    throw new TypeError(`${ctx}.status is not a known goal status`);
  const src = optionalString(value, 'source', ctx);
  if (src && src !== 'doc' && src !== 'manual')
    throw new TypeError(`${ctx}.source must be doc|manual when present`);
  return {
    id: requireString(value, 'id', ctx),
    missionId: requireString(value, 'missionId', ctx),
    title: requireString(value, 'title', ctx),
    category: optionalString(value, 'category', ctx),
    order: requireNumber(value, 'order', ctx),
    status: status as GoalStatusDto,
    progress: requireNumber(value, 'progress', ctx),
    assigneeId: optionalString(value, 'assigneeId', ctx),
    eta: optionalString(value, 'eta', ctx),
    due: optionalString(value, 'due', ctx),
    suggestedAgentKinds: requireStringArray(value, 'suggestedAgentKinds', ctx),
    source: src as WorkspaceGoalSnapshotDto['source'],
    fromDocId: optionalString(value, 'fromDocId', ctx),
    detail: parseMissionDetail(value['detail'], `${ctx}.detail`),
    artifacts: optionalArray(value, 'artifacts', ctx, (artifact, artifactIndex) =>
      parseGoalArtifactSnapshot(artifact, artifactIndex, ctx),
    ),
  };
}

const MISSION_STATUSES = new Set<MissionStatusDto>(['deployed', 'active', 'pending']);

function parseMissionDetail(
  value: unknown,
  ctx: string,
): WorkspaceMissionDetailSnapshotDto | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object when present`);
  return {
    purpose: optionalString(value, 'purpose', ctx),
    deliverable: optionalString(value, 'deliverable', ctx),
    dependencies: optionalString(value, 'dependencies', ctx),
    completionCriteria: optionalString(value, 'completionCriteria', ctx),
    validation: optionalString(value, 'validation', ctx),
    stopConditions: optionalString(value, 'stopConditions', ctx),
  };
}

function parseMissionSnapshot(value: unknown, i: number): WorkspaceMissionSnapshotDto {
  const ctx = `missions[${i}]`;
  if (!isRecord(value)) throw new TypeError(`${ctx} must be an object`);
  const status = requireString(value, 'status', ctx);
  if (!MISSION_STATUSES.has(status as MissionStatusDto))
    throw new TypeError(`${ctx}.status is not a known mission status`);
  const src = requireString(value, 'source', ctx);
  if (src !== 'doc' && src !== 'manual') throw new TypeError(`${ctx}.source must be doc|manual`);
  return {
    id: requireString(value, 'id', ctx),
    title: requireString(value, 'title', ctx),
    teamId: requireString(value, 'teamId', ctx),
    projectId: requireString(value, 'projectId', ctx),
    workAreaId: optionalString(value, 'workAreaId', ctx),
    status: status as MissionStatusDto,
    source: src as 'doc' | 'manual',
    fromDocId: optionalString(value, 'fromDocId', ctx),
    reportId: optionalString(value, 'reportId', ctx),
    detail: parseMissionDetail(value['detail'], `${ctx}.detail`),
    goals: requireArray(value, 'goals', ctx, (g, gi) => parseGoalSnapshot(g, i, gi)),
  };
}

export function parseProjectWorkspaceSnapshot(raw: unknown): ProjectWorkspaceSnapshotDto {
  const ctx = 'ProjectWorkspaceSnapshotDto';
  if (!isRecord(raw)) throw new TypeError(`${ctx} must be an object`);
  const src = requireString(raw, 'source', ctx);
  if (src !== 'obsidian' && src !== 'notion')
    throw new TypeError(`${ctx}.source must be obsidian|notion`);
  return {
    revision: requireString(raw, 'revision', ctx),
    source: src,
    syncedAt: requireString(raw, 'syncedAt', ctx),
    diagnostics: optionalArray(raw, 'diagnostics', ctx, parseDiagnostic),
    documents: requireArray(raw, 'documents', ctx, parseDocumentSnapshot),
    missions: requireArray(raw, 'missions', ctx, parseMissionSnapshot),
    activeDocumentId: optionalString(raw, 'activeDocumentId', ctx),
    users: requireArray(raw, 'users', ctx, parseUserSnapshot),
    teams: requireArray(raw, 'teams', ctx, parseTeamSnapshot),
    memberships: requireArray(raw, 'memberships', ctx, parseMembershipSnapshot),
    projects: requireArray(raw, 'projects', ctx, parseProjectSnapshot),
    workAreas: requireArray(raw, 'workAreas', ctx, parseWorkAreaSnapshot),
    personalContext: parsePersonalContext(raw['personalContext']),
  };
}
