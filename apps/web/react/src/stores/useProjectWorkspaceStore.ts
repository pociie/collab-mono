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
} from '@collab/app-board';
import type { PersonalSettingsDto } from '@collab/app-admin';
import {
  computeEffectiveWorkAreaIds,
  firstValidProject,
  normalizeProjectWorkspaceSnapshot,
  resolveSnapshotSelection,
} from '@/stores/project-workspace-normalization';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
export type {
  DeadlineRange,
  DocumentSort,
  DocumentViewMode,
} from '@/stores/workspace-document-ui-store';
export type {
  MissionSort,
  MissionViewMode,
  MissionSourceFilter,
} from '@/stores/workspace-mission-ui-store';

// ── Sync state ────────────────────────────────────────────────────────────────

export type SyncStatus = 'idle' | 'syncing' | 'error';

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

  /** Drops all identity- and workspace-scoped client state before it can be
   * rehydrated for a newly authenticated principal. */
  resetWorkspace(): void;

  /** Optimistic: select a different project within the current team. */
  selectProject(projectId: string): boolean;

  /** Optimistic: select a different team and pick the first valid project. */
  selectTeam(teamId: string): boolean;

  /** Optimistic: update assigned work areas for the current project. */
  updateAssignedWorkAreas(ids: string[]): void;

  setSyncStatus(status: SyncStatus, error?: string): void;
}

// ── Initial state ─────────────────────────────────────────────────────────────

const INITIAL: Omit<
  ProjectWorkspaceStore,
  | 'hydrateFromSnapshot'
  | 'hydratePersonalSettings'
  | 'selectProject'
  | 'selectTeam'
  | 'updateAssignedWorkAreas'
  | 'setSyncStatus'
  | 'patchSlotPluginMap'
  | 'resetWorkspace'
> = {
  revision: 'unloaded',
  source: null,
  syncStatus: 'idle',
  lastAttemptedAt: undefined,
  lastSucceededAt: undefined,
  syncError: undefined,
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
};

// ── Store ─────────────────────────────────────────────────────────────────────

export const useProjectWorkspaceStore = create<ProjectWorkspaceStore>()((set, get) => ({
  ...INITIAL,

  hydrateFromSnapshot(snapshot) {
    if (snapshot.revision === get().revision) return;

    const normalized = normalizeProjectWorkspaceSnapshot(snapshot);
    const selection = resolveSnapshotSelection({
      snapshot,
      normalized,
      currentActiveDocumentId: useWorkspaceDocumentUiStore.getState().activeDocumentId,
      currentSelectedMissionId: useWorkspaceMissionUiStore.getState().selectedMissionId,
    });

    set({
      revision: snapshot.revision,
      source: snapshot.source,
      syncStatus: 'idle',
      syncError: undefined,
      lastSucceededAt: snapshot.syncedAt,
      diagnostics: snapshot.diagnostics ?? [],

      ...normalized,

      currentUserId: snapshot.personalContext.userId,
      activeTeamId: selection.activeTeamId,
      activeProjectId: selection.activeProjectId,
      assignedWorkAreaIds: snapshot.personalContext.assignedWorkAreaIds,
      slotPluginMap: snapshot.personalContext.slotPluginMap ?? {},
    });
    useWorkspaceDocumentUiStore.getState().setActiveDocument(selection.activeDocumentId);
    useWorkspaceMissionUiStore.getState().hydrateSelectedMission(selection.selectedMissionId);
  },

  hydratePersonalSettings(settings) {
    const current = get();
    // Don't overwrite selection if active IDs are already correct (optimistic consistency)
    const teamChanged = settings.activeTeamId !== current.activeTeamId;
    const projectChanged = settings.activeProjectId !== current.activeProjectId;
    const userChanged = settings.userId !== current.currentUserId;

    if (
      !teamChanged &&
      !projectChanged &&
      !userChanged &&
      JSON.stringify(settings.assignedWorkAreaIds) === JSON.stringify(current.assignedWorkAreaIds)
    ) {
      return;
    }

    set(s => {
      const resolvedTeamId = settings.activeTeamId;
      // Only fall back to firstValidProject when projects are already loaded AND the team
      // changed to a different one. On cold start projectsById is empty, so trust the
      // server-returned activeProjectId directly — hydrateFromSnapshot will re-validate later.
      const hasProjects = Object.keys(s.projectsById).length > 0;
      const resolvedProjectId =
        teamChanged && hasProjects
          ? firstValidProject(resolvedTeamId, s.projectsById)
          : settings.activeProjectId;

      return {
        currentUserId: settings.userId,
        activeTeamId: resolvedTeamId,
        activeProjectId: resolvedProjectId,
        assignedWorkAreaIds: settings.assignedWorkAreaIds,
        slotPluginMap: settings.slotPluginMap ?? s.slotPluginMap,
      };
    });
    if (projectChanged) {
      useWorkspaceDocumentUiStore.getState().resetDocumentSelection();
      useWorkspaceMissionUiStore.getState().resetMissionSelection();
    }
  },

  selectProject(projectId) {
    const { projectsById, activeTeamId } = get();
    const project = projectsById[projectId];
    if (!project || project.teamId !== activeTeamId || project.status !== 'active') return false;
    set({ activeProjectId: projectId });
    useWorkspaceDocumentUiStore.getState().resetDocumentSelection();
    useWorkspaceMissionUiStore.getState().resetMissionSelection();
    return true;
  },

  selectTeam(teamId) {
    const { teamsById, projectsById } = get();
    if (!teamsById[teamId]) return false;
    const firstProject = firstValidProject(teamId, projectsById);
    set({ activeTeamId: teamId, activeProjectId: firstProject });
    useWorkspaceDocumentUiStore.getState().resetDocumentSelection();
    useWorkspaceMissionUiStore.getState().resetMissionSelection();
    return true;
  },

  updateAssignedWorkAreas(ids) {
    const { projectsById, activeProjectId } = get();
    const project = projectsById[activeProjectId];
    const filtered = project ? ids.filter(id => project.activeWorkAreaIds.includes(id)) : ids;
    set({ assignedWorkAreaIds: filtered });
  },

  setSyncStatus: (status, error) =>
    set({ syncStatus: status, syncError: error, lastAttemptedAt: new Date().toISOString() }),

  patchSlotPluginMap: map => set({ slotPluginMap: map }),

  resetWorkspace: () => {
    set(INITIAL);
    useWorkspaceDocumentUiStore.getState().resetDocumentSelection();
    useWorkspaceMissionUiStore.getState().resetMissionSelection();
  },
}));

/**
 * Used by session transitions that happen outside the normal workspace shell
 * (for example invitation redemption). Keeping it here prevents the startup
 * boundary from needing to know the store's internal normalized shape.
 */
export function resetProjectWorkspaceState(): void {
  useProjectWorkspaceStore.getState().resetWorkspace();
}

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
