/**
 * useProjectWorkspaceStore — Phase 6 items 6-8, 11 (SSD-14)
 *
 * Single source of truth for the current project workspace in the client.
 * Normalized entities from the ProjectWorkspaceSnapshotDto are stored by ID;
 * display-derived values (initials, avatar color, effectiveWorkAreaIds) are
 * computed by selectors, not stored here.
 *
 * hydrateFromSnapshot() is called by resource apply() methods after every
 * successful load. It skips the update if the revision hasn't changed.
 */

import { create } from 'zustand';
import type {
  ProjectWorkspaceSnapshotDto,
  UserSnapshotDto,
  TeamSnapshotDto,
  MembershipSnapshotDto,
  ProjectSnapshotDto,
  WorkAreaSnapshotDto,
  WorkspaceDocumentSnapshotDto,
  WorkspaceMissionSnapshotDto,
  WorkspaceSyncDiagnosticDto,
} from '@collab/workspace-contracts';
import type { PersonalSettingsDto } from '@collab/team-contracts';
import type { GoalStatusDto } from '@collab/workspace-contracts';

// ── Sync state ────────────────────────────────────────────────────────────────

export type SyncStatus = 'idle' | 'syncing' | 'error';

// ── Document and Mission UI state ─────────────────────────────────────────────

export type DocumentViewMode = 'all' | 'by-work-area' | 'by-deadline' | 'by-source' | 'search';
export type DeadlineRange = 'overdue' | 'today' | 'week' | 'later' | null;
export type DocumentSort = 'due-asc' | 'due-desc' | 'title-asc';

export type MissionViewMode = 'pool' | 'mine' | 'team';
export type MissionSort = 'eta-asc' | 'eta-desc' | 'status';

// ── Store interface ───────────────────────────────────────────────────────────

interface ProjectWorkspaceStore {
  // ── Sync metadata ───────────────────────────────────────────────
  revision: string;
  source: 'obsidian' | 'notion' | null;
  syncStatus: SyncStatus;
  lastAttemptedAt?: string;
  lastSucceededAt?: string;
  syncError?: string;
  diagnostics: WorkspaceSyncDiagnosticDto[];

  // ── Normalized entities ─────────────────────────────────────────
  usersById: Record<string, UserSnapshotDto>;
  teamsById: Record<string, TeamSnapshotDto>;
  /** Key format: `${teamId}:${userId}` */
  teamMembershipsByKey: Record<string, MembershipSnapshotDto>;
  projectsById: Record<string, ProjectSnapshotDto>;
  documentsById: Record<string, WorkspaceDocumentSnapshotDto>;
  documentIds: string[];
  missionsById: Record<string, WorkspaceMissionSnapshotDto>;
  missionIds: string[];
  workAreasById: Record<string, WorkAreaSnapshotDto>;
  workAreaIds: string[];

  // ── User / Team / Project selection ────────────────────────────
  currentUserId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  slotPluginMap: Record<string, string[]>;

  // ── Document UI state ───────────────────────────────────────────
  activeDocumentId?: string;
  documentViewMode: DocumentViewMode;
  documentSearch: string;
  selectedWorkAreaIds: string[];
  selectedSources: string[];
  deadlineRange: DeadlineRange;
  documentSort: DocumentSort;

  // ── Mission UI state ────────────────────────────────────────────
  missionViewMode: MissionViewMode;
  missionSearch: string;
  /** null = show all active statuses (planned | executing | decision_pending) */
  missionStatusFilter: GoalStatusDto[] | null;
  selectedMissionWorkAreaIds: string[];
  selectedMissionSources: ('doc' | 'manual')[];
  missionSort: MissionSort;
  draggingMissionId?: string;
  dragOverLaneId?: string;
  selectedMissionId?: string;
  missionEditorOpen: boolean;
  /** True immediately after "내 작업으로 가져오기" — workspace reads this to auto-open the doc drawer. */
  missionFromEditor: boolean;
  /** True when navigating to workspace to start AI workflow execution. */
  launchOrchestratorOnEnter: boolean;

  // ── Actions ─────────────────────────────────────────────────────

  /**
   * Apply a validated snapshot to the store. Skips update if revision matches.
   * Normalizes all entities and validates selection state after hydration.
   */
  hydrateFromSnapshot(snapshot: ProjectWorkspaceSnapshotDto): void;

  /**
   * Sync personal settings (team/project selection, assigned work areas) from
   * the server. Only updates selection fields — does not touch entity tables.
   */
  hydratePersonalSettings(settings: PersonalSettingsDto): void;

  /** Optimistic patch for plugin settings (used by updatePluginSettingsWorkflow). */
  patchSlotPluginMap(map: Record<string, string[]>): void;

  /** Optimistic: select a different project within the current team. */
  selectProject(projectId: string): void;

  /** Optimistic: select a different team and pick the first valid project. */
  selectTeam(teamId: string): void;

  /** Optimistic: update assigned work areas for the current project. */
  updateAssignedWorkAreas(ids: string[]): void;

  setActiveDocument(id: string | undefined): void;
  setDocumentViewMode(mode: DocumentViewMode): void;
  setDocumentSearch(q: string): void;
  setSelectedWorkAreaIds(ids: string[]): void;
  setSelectedSources(sources: string[]): void;
  setDeadlineRange(range: DeadlineRange): void;
  setDocumentSort(sort: DocumentSort): void;

  setMissionViewMode(mode: MissionViewMode): void;
  setMissionSearch(q: string): void;
  setMissionStatusFilter(statuses: GoalStatusDto[] | null): void;
  setSelectedMissionWorkAreaIds(ids: string[]): void;
  setSelectedMissionSources(sources: ('doc' | 'manual')[]): void;
  setMissionSort(sort: MissionSort): void;
  setDraggingMission(id: string | undefined): void;
  setDragOverLane(id: string | undefined): void;
  selectMission(id: string | undefined): void;
  setMissionEditorOpen(open: boolean): void;
  setMissionFromEditor(v: boolean): void;
  setLaunchOrchestratorOnEnter(v: boolean): void;

  setSyncStatus(status: SyncStatus, error?: string): void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function toRecord<T extends object>(
  items: T[],
  keyOf: (item: T) => string,
): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of items) out[keyOf(item)] = item;
  return out;
}

function membershipKey(m: MembershipSnapshotDto): string {
  return `${m.teamId}:${m.userId}`;
}

/**
 * Intersection of project's activeWorkAreaIds and user's assignedWorkAreaIds.
 * Falls back to the project's full active set when assigned is empty.
 */
function computeEffectiveWorkAreaIds(
  project: ProjectSnapshotDto | undefined,
  assignedWorkAreaIds: string[],
): string[] {
  if (!project) return assignedWorkAreaIds;
  const active = project.activeWorkAreaIds;
  if (assignedWorkAreaIds.length === 0) return active;
  return active.filter(id => assignedWorkAreaIds.includes(id));
}

function firstValidProject(
  teamId: string,
  projectsById: Record<string, ProjectSnapshotDto>,
): string {
  const match = Object.values(projectsById).find(
    p => p.teamId === teamId && p.status === 'active',
  );
  return match?.projectId ?? '';
}

// ── Initial state ─────────────────────────────────────────────────────────────

const INITIAL: Omit<
  ProjectWorkspaceStore,
  | 'hydrateFromSnapshot'
  | 'hydratePersonalSettings'
  | 'selectProject'
  | 'selectTeam'
  | 'updateAssignedWorkAreas'
  | 'setActiveDocument'
  | 'setDocumentViewMode'
  | 'setDocumentSearch'
  | 'setSelectedWorkAreaIds'
  | 'setSelectedSources'
  | 'setDeadlineRange'
  | 'setDocumentSort'
  | 'setMissionViewMode'
  | 'setMissionSearch'
  | 'setMissionStatusFilter'
  | 'setSelectedMissionWorkAreaIds'
  | 'setSelectedMissionSources'
  | 'setMissionSort'
  | 'setDraggingMission'
  | 'setDragOverLane'
  | 'selectMission'
  | 'setMissionEditorOpen'
  | 'setMissionFromEditor'
  | 'setLaunchOrchestratorOnEnter'
  | 'setSyncStatus'
  | 'patchSlotPluginMap'
> = {
  revision: 'unloaded',
  source: null,
  syncStatus: 'idle',
  diagnostics: [],

  usersById: {},
  teamsById: {},
  teamMembershipsByKey: {},
  projectsById: {},
  documentsById: {},
  documentIds: [],
  missionsById: {},
  missionIds: [],
  workAreasById: {},
  workAreaIds: [],

  currentUserId: '',
  activeTeamId: '',
  activeProjectId: '',
  assignedWorkAreaIds: [],
  slotPluginMap: {},

  activeDocumentId: undefined,
  documentViewMode: 'all',
  documentSearch: '',
  selectedWorkAreaIds: [],
  selectedSources: [],
  deadlineRange: null,
  documentSort: 'due-asc',

  missionViewMode: 'pool',
  missionSearch: '',
  missionStatusFilter: null,
  selectedMissionWorkAreaIds: [],
  selectedMissionSources: [],
  missionSort: 'eta-asc',
  draggingMissionId: undefined,
  dragOverLaneId: undefined,
  selectedMissionId: undefined,
  missionEditorOpen: false,
  missionFromEditor: false,
  launchOrchestratorOnEnter: false,
};

// ── Store ─────────────────────────────────────────────────────────────────────

export const useProjectWorkspaceStore = create<ProjectWorkspaceStore>()((set, get) => ({
  ...INITIAL,

  hydrateFromSnapshot(snapshot) {
    if (snapshot.revision === get().revision) return;

    // Normalize entities
    const usersById = toRecord(snapshot.users, u => u.userId);
    const teamsById = toRecord(snapshot.teams, t => t.teamId);
    const teamMembershipsByKey = toRecord(snapshot.memberships, membershipKey);
    const projectsById = toRecord(snapshot.projects, p => p.projectId);
    const documentsById = toRecord(snapshot.documents, d => d.id);
    const documentIds = snapshot.documents.map(d => d.id);
    const missionsById = toRecord(snapshot.missions, m => m.id);
    const missionIds = snapshot.missions.map(m => m.id);
    const workAreasById = toRecord(snapshot.workAreas, w => w.workAreaId);
    const workAreaIds = snapshot.workAreas.map(w => w.workAreaId);

    // Validate selection
    const { activeTeamId, activeProjectId, assignedWorkAreaIds } =
      snapshot.personalContext;

    const validTeam = teamsById[activeTeamId] !== undefined;
    const resolvedTeamId = validTeam ? activeTeamId : Object.keys(teamsById)[0] ?? '';

    const candidateProjectId = validTeam ? activeProjectId : '';
    const validProject =
      candidateProjectId !== '' &&
      projectsById[candidateProjectId]?.teamId === resolvedTeamId &&
      projectsById[candidateProjectId]?.status === 'active';
    const resolvedProjectId = validProject
      ? candidateProjectId
      : firstValidProject(resolvedTeamId, projectsById);

    // Validate active document
    const currentActiveDocId = get().activeDocumentId;
    const resolvedActiveDocId =
      snapshot.activeDocumentId ??
      (currentActiveDocId && documentsById[currentActiveDocId]
        ? currentActiveDocId
        : documentIds[0]);

    // Validate selected mission
    const currentMissionId = get().selectedMissionId;
    const resolvedMissionId =
      currentMissionId && missionsById[currentMissionId] ? currentMissionId : undefined;

    set({
      revision: snapshot.revision,
      source: snapshot.source,
      syncStatus: 'idle',
      syncError: undefined,
      lastSucceededAt: snapshot.syncedAt,
      diagnostics: snapshot.diagnostics ?? [],

      usersById,
      teamsById,
      teamMembershipsByKey,
      projectsById,
      documentsById,
      documentIds,
      missionsById,
      missionIds,
      workAreasById,
      workAreaIds,

      currentUserId: snapshot.personalContext.userId,
      activeTeamId: resolvedTeamId,
      activeProjectId: resolvedProjectId,
      assignedWorkAreaIds,
      slotPluginMap: snapshot.personalContext.slotPluginMap ?? {},

      activeDocumentId: resolvedActiveDocId,
      selectedMissionId: resolvedMissionId,
      missionEditorOpen: resolvedMissionId ? get().missionEditorOpen : false,
    });
  },

  hydratePersonalSettings(settings) {
    const current = get();
    // Don't overwrite selection if active IDs are already correct (optimistic consistency)
    const teamChanged = settings.activeTeamId !== current.activeTeamId;
    const projectChanged = settings.activeProjectId !== current.activeProjectId;
    const userChanged = settings.userId !== current.currentUserId;

    if (!teamChanged && !projectChanged && !userChanged &&
        JSON.stringify(settings.assignedWorkAreaIds) === JSON.stringify(current.assignedWorkAreaIds)) {
      return;
    }

    set(s => {
      const resolvedTeamId = settings.activeTeamId;
      // Only fall back to firstValidProject when projects are already loaded AND the team
      // changed to a different one. On cold start projectsById is empty, so trust the
      // server-returned activeProjectId directly — hydrateFromSnapshot will re-validate later.
      const hasProjects = Object.keys(s.projectsById).length > 0;
      const resolvedProjectId = (teamChanged && hasProjects)
        ? firstValidProject(resolvedTeamId, s.projectsById)
        : settings.activeProjectId;

      return {
        currentUserId: settings.userId,
        activeTeamId: resolvedTeamId,
        activeProjectId: resolvedProjectId,
        assignedWorkAreaIds: settings.assignedWorkAreaIds,
        slotPluginMap: settings.slotPluginMap ?? s.slotPluginMap,
        // Reset document/mission selection when project changes
        activeDocumentId: projectChanged ? undefined : s.activeDocumentId,
        selectedMissionId: projectChanged ? undefined : s.selectedMissionId,
        missionEditorOpen: projectChanged ? false : s.missionEditorOpen,
      };
    });
  },

  selectProject(projectId) {
    const { projectsById, activeTeamId } = get();
    const project = projectsById[projectId];
    if (!project || project.teamId !== activeTeamId || project.status !== 'active') return;
    set({ activeProjectId: projectId, activeDocumentId: undefined, selectedMissionId: undefined, missionEditorOpen: false });
  },

  selectTeam(teamId) {
    const { teamsById, projectsById } = get();
    if (!teamsById[teamId]) return;
    const firstProject = firstValidProject(teamId, projectsById);
    set({ activeTeamId: teamId, activeProjectId: firstProject, activeDocumentId: undefined, selectedMissionId: undefined, missionEditorOpen: false });
  },

  updateAssignedWorkAreas(ids) {
    const { projectsById, activeProjectId } = get();
    const project = projectsById[activeProjectId];
    const filtered = project
      ? ids.filter(id => project.activeWorkAreaIds.includes(id))
      : ids;
    set({ assignedWorkAreaIds: filtered });
  },

  setActiveDocument: (id) => set({ activeDocumentId: id }),
  setDocumentViewMode: (mode) => set({ documentViewMode: mode }),
  setDocumentSearch: (q) => set({ documentSearch: q }),
  setSelectedWorkAreaIds: (ids) => set({ selectedWorkAreaIds: ids }),
  setSelectedSources: (sources) => set({ selectedSources: sources }),
  setDeadlineRange: (range) => set({ deadlineRange: range }),
  setDocumentSort: (sort) => set({ documentSort: sort }),

  setMissionViewMode: (mode) => set({ missionViewMode: mode }),
  setMissionSearch: (q) => set({ missionSearch: q }),
  setMissionStatusFilter: (statuses) => set({ missionStatusFilter: statuses }),
  setSelectedMissionWorkAreaIds: (ids) => set({ selectedMissionWorkAreaIds: ids }),
  setSelectedMissionSources: (sources) => set({ selectedMissionSources: sources }),
  setMissionSort: (sort) => set({ missionSort: sort }),
  setDraggingMission: (id) => set({ draggingMissionId: id }),
  setDragOverLane: (id) => set({ dragOverLaneId: id }),
  selectMission: (id) => set({ selectedMissionId: id }),
  setMissionEditorOpen: (open) => set({ missionEditorOpen: open }),
  setMissionFromEditor: (v) => set({ missionFromEditor: v }),
  setLaunchOrchestratorOnEnter: (v) => set({ launchOrchestratorOnEnter: v }),

  setSyncStatus: (status, error) =>
    set({ syncStatus: status, syncError: error, lastAttemptedAt: new Date().toISOString() }),

  patchSlotPluginMap: (map) => set({ slotPluginMap: map }),
}));

// ── Derived selectors ─────────────────────────────────────────────────────────

/** Active project's work areas intersected with assigned work areas. */
export function selectEffectiveWorkAreaIds(state: ProjectWorkspaceStore): string[] {
  return computeEffectiveWorkAreaIds(
    state.projectsById[state.activeProjectId],
    state.assignedWorkAreaIds,
  );
}

/** Active projects in the current team, sorted by name. */
export function selectAvailableProjectIds(state: ProjectWorkspaceStore): string[] {
  return Object.values(state.projectsById)
    .filter(p => p.teamId === state.activeTeamId && p.status === 'active')
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(p => p.projectId);
}
