import { create } from 'zustand';

export type DocumentViewMode = 'all' | 'by-work-area' | 'by-deadline' | 'by-source' | 'search';
export type DeadlineRange = 'overdue' | 'today' | 'week' | 'later' | null;
export type DocumentSort = 'due-asc' | 'due-desc' | 'title-asc';

interface WorkspaceDocumentUiStore {
  activeDocumentId?: string;
  documentViewMode: DocumentViewMode;
  documentSearch: string;
  selectedWorkAreaIds: string[];
  selectedSources: string[];
  deadlineRange: DeadlineRange;
  documentSort: DocumentSort;

  setActiveDocument(id: string | undefined): void;
  setDocumentViewMode(mode: DocumentViewMode): void;
  setDocumentSearch(q: string): void;
  setSelectedWorkAreaIds(ids: string[]): void;
  setSelectedSources(sources: string[]): void;
  setDeadlineRange(range: DeadlineRange): void;
  setDocumentSort(sort: DocumentSort): void;
  resetDocumentSelection(): void;
}

export const useWorkspaceDocumentUiStore = create<WorkspaceDocumentUiStore>((set) => ({
  activeDocumentId: undefined,
  documentViewMode: 'all',
  documentSearch: '',
  selectedWorkAreaIds: [],
  selectedSources: [],
  deadlineRange: null,
  documentSort: 'due-asc',

  setActiveDocument: (id) => set({ activeDocumentId: id }),
  setDocumentViewMode: (mode) => set({ documentViewMode: mode }),
  setDocumentSearch: (q) => set({ documentSearch: q }),
  setSelectedWorkAreaIds: (ids) => set({ selectedWorkAreaIds: ids }),
  setSelectedSources: (sources) => set({ selectedSources: sources }),
  setDeadlineRange: (range) => set({ deadlineRange: range }),
  setDocumentSort: (sort) => set({ documentSort: sort }),
  resetDocumentSelection: () => set({ activeDocumentId: undefined }),
}));
