import { create } from 'zustand';

const DEFAULT_TEAM_ID = 'product';

function readTeamIdFromUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_TEAM_ID;
  return new URLSearchParams(window.location.search).get('teamId') ?? DEFAULT_TEAM_ID;
}

function syncTeamIdToUrl(teamId: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set('teamId', teamId);
  window.history.replaceState(window.history.state, '', url);
}

interface WorkspaceUiStore {
  activeTeamId: string;
  activeDocId: string | null;
  selectTeam(teamId: string): void;
  selectDocument(docId: string): void;
}

export const useWorkspaceUiStore = create<WorkspaceUiStore>((set) => ({
  activeTeamId: readTeamIdFromUrl(),
  activeDocId: null,

  selectTeam(teamId) {
    syncTeamIdToUrl(teamId);
    set({ activeTeamId: teamId, activeDocId: null });
  },

  selectDocument(docId) {
    set({ activeDocId: docId });
  },
}));
