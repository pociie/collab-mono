/**
 * Document selectors — Phase 6 item 13 (SSD-14)
 *
 * Pure functions that derive document groups from the normalized entity state.
 * No server request is made — all derivation is from the Zustand store.
 *
 * Filtering order (§10 of the plan):
 *   1. activeTeamId + activeProjectId must match
 *   2. effectiveWorkAreaIds applied as an optional additional filter
 *   3. enabledWorkAreaIds (from engineering settings) — restricts to enabled areas
 *   4. selectedWorkAreaIds from the UI chip selection (narrows within enabled set, empty = all enabled)
 *   5. deadlineRange restricts to a specific temporal bucket (null = all)
 *   6. selectedSources restricts by storage adapter prefix (empty = all)
 *   7. documentSearch case-insensitive title match (empty = all)
 * Then grouped according to documentViewMode.
 */

import { useMemo } from 'react';
import type {
  WorkspaceDocumentSnapshotDto,
  WorkAreaSnapshotDto,
} from '@collab/workspace-contracts';
import {
  useProjectWorkspaceStore,
} from '@/stores/useProjectWorkspaceStore';
import {
  useWorkspaceDocumentUiStore,
  type DocumentViewMode,
  type DeadlineRange,
  type DocumentSort,
} from '@/stores/workspace-document-ui-store';

// ── Display types ─────────────────────────────────────────────────────────────

export interface DocumentCardDto {
  id: string;
  title: string;
  workAreaId: string;
  workAreaLabel: string;
  dueDate: string;
  source: string;
  icon?: string;
  candidateCount: number;
  active: boolean;
}

export interface DocumentGroupDto {
  id: string;
  label: string;
  color?: string;
  documents: DocumentCardDto[];
}

export interface DocumentSelectionResult {
  groups: DocumentGroupDto[];
  totalCount: number;
}

// ── Deadline helpers ──────────────────────────────────────────────────────────

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function weekFromNowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

function deadlineBucket(dueDate: string, today: string, weekEnd: string): DeadlineRange {
  if (dueDate < today) return 'overdue';
  if (dueDate === today) return 'today';
  if (dueDate <= weekEnd) return 'week';
  return 'later';
}

const DEADLINE_LABEL: Record<NonNullable<DeadlineRange>, string> = {
  overdue: '기한 초과',
  today: '오늘',
  week: '7일 이내',
  later: '이후 일정',
};

const DEADLINE_COLOR: Record<NonNullable<DeadlineRange>, string> = {
  overdue: 'var(--error)',
  today: 'var(--warn)',
  week: 'var(--info)',
  later: 'var(--fg-subtle)',
};

const DEADLINE_ORDER: NonNullable<DeadlineRange>[] = ['overdue', 'today', 'week', 'later'];

// ── Source helpers ────────────────────────────────────────────────────────────

function sourceAdapter(source: string): string {
  const prefix = source.split(':')[0];
  if (prefix === 'obsidian') return 'Obsidian';
  if (prefix === 'notion') return 'Notion';
  return prefix || source;
}

// ── Sort helper ───────────────────────────────────────────────────────────────

function sortDocuments(docs: DocumentCardDto[], sort: DocumentSort): DocumentCardDto[] {
  const sorted = [...docs];
  switch (sort) {
    case 'due-asc': sorted.sort((a, b) => a.dueDate.localeCompare(b.dueDate)); break;
    case 'due-desc': sorted.sort((a, b) => b.dueDate.localeCompare(a.dueDate)); break;
    case 'title-asc': sorted.sort((a, b) => a.title.localeCompare(b.title)); break;
  }
  return sorted;
}

// ── Pure projection ───────────────────────────────────────────────────────────

export interface DocumentSelectionInput {
  documentsById: Record<string, WorkspaceDocumentSnapshotDto>;
  documentIds: string[];
  workAreasById: Record<string, WorkAreaSnapshotDto>;
  activeTeamId: string;
  activeProjectId: string;
  effectiveWorkAreaIds: string[];
  /** Engineering-settings toggle — only show docs in these areas. Empty = all enabled. */
  enabledWorkAreaIds: string[];
  revision: string;
  // UI filter state
  documentViewMode: DocumentViewMode;
  /** Chip selection within the enabled set. Empty = show all enabled areas. */
  selectedWorkAreaIds: string[];
  selectedSources: string[];
  deadlineRange: DeadlineRange;
  documentSearch: string;
  documentSort: DocumentSort;
}

export function computeDocumentGroups(input: DocumentSelectionInput): DocumentSelectionResult {
  const {
    documentsById,
    documentIds,
    workAreasById,
    activeTeamId,
    activeProjectId,
    effectiveWorkAreaIds,
    enabledWorkAreaIds,
    revision,
    documentViewMode,
    selectedWorkAreaIds,
    selectedSources,
    deadlineRange,
    documentSearch,
    documentSort,
  } = input;

  if (revision === 'unloaded' || !activeTeamId || !activeProjectId) {
    return { groups: [], totalCount: 0 };
  }

  const today = todayIso();
  const weekEnd = weekFromNowIso();
  const searchLower = documentSearch.toLowerCase();

  // Map documents to display cards and apply all filters
  const cards: DocumentCardDto[] = [];

  for (const id of documentIds) {
    const doc = documentsById[id];
    if (!doc) continue;

    // 1. Team + Project scope
    // Docs with an empty projectId (e.g. Notion rows missing the ProjectId field) are
    // treated as "unassigned" and shown in every project rather than hidden entirely.
    if (doc.teamId !== activeTeamId) continue;
    if (doc.projectId && doc.projectId !== activeProjectId) continue;

    // 2. effectiveWorkAreaIds filter: restricts to this project's active work areas.
    // Skipped for unassigned docs (empty projectId) — they cross project boundaries and
    // shouldn't be hidden just because their workAreaId isn't in the current project config.
    if (
      doc.projectId &&
      effectiveWorkAreaIds.length > 0 &&
      !effectiveWorkAreaIds.includes(doc.workAreaId)
    ) {
      continue;
    }

    // 3. enabledWorkAreaIds: engineering toggle (non-empty = filter to enabled areas only)
    if (
      enabledWorkAreaIds.length > 0 &&
      doc.workAreaId !== undefined &&
      !enabledWorkAreaIds.includes(doc.workAreaId)
    ) {
      continue;
    }

    // 4. UI chip selection: narrows within the enabled set (empty = show all enabled)
    if (
      selectedWorkAreaIds.length > 0 &&
      doc.workAreaId !== undefined &&
      !selectedWorkAreaIds.includes(doc.workAreaId)
    ) {
      continue;
    }

    // 4. deadlineRange filter
    if (deadlineRange !== null) {
      const bucket = deadlineBucket(doc.dueDate, today, weekEnd);
      if (bucket !== deadlineRange) continue;
    }

    // 5. selectedSources filter (empty = show all)
    if (selectedSources.length > 0) {
      if (!selectedSources.includes(sourceAdapter(doc.source))) continue;
    }

    // 6. Text search on title
    if (searchLower && !doc.title.toLowerCase().includes(searchLower)) continue;

    const workArea = doc.workAreaId ? workAreasById[doc.workAreaId] : undefined;
    cards.push({
      id: doc.id,
      title: doc.title,
      workAreaId: doc.workAreaId ?? '',
      workAreaLabel: workArea?.label ?? doc.workAreaId ?? '',
      dueDate: doc.dueDate,
      source: doc.source,
      icon: doc.icon,
      candidateCount: doc.candidateCount,
      active: doc.active,
    });
  }

  // Group by view mode
  let groups: DocumentGroupDto[];

  switch (documentViewMode) {
    case 'by-work-area': {
      const map = new Map<string, DocumentCardDto[]>();
      for (const card of cards) {
        const key = card.workAreaId || '__none__';
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(card);
      }
      groups = Array.from(map.entries()).map(([key, docs]) => {
        const area = key !== '__none__' ? workAreasById[key] : undefined;
        return {
          id: key,
          label: area?.label ?? key,
          color: area?.color,
          documents: sortDocuments(docs, documentSort),
        };
      });
      break;
    }

    case 'by-deadline': {
      const buckets = new Map<NonNullable<DeadlineRange>, DocumentCardDto[]>(
        DEADLINE_ORDER.map(k => [k, []]),
      );
      for (const card of cards) {
        const bucket = deadlineBucket(card.dueDate, today, weekEnd) as NonNullable<DeadlineRange>;
        buckets.get(bucket)!.push(card);
      }
      groups = DEADLINE_ORDER
        .filter(key => buckets.get(key)!.length > 0)
        .map(key => ({
          id: key,
          label: DEADLINE_LABEL[key],
          color: DEADLINE_COLOR[key],
          documents: sortDocuments(buckets.get(key)!, documentSort),
        }));
      break;
    }

    case 'by-source': {
      const map = new Map<string, DocumentCardDto[]>();
      for (const card of cards) {
        const adapter = sourceAdapter(card.source);
        if (!map.has(adapter)) map.set(adapter, []);
        map.get(adapter)!.push(card);
      }
      groups = Array.from(map.entries()).map(([adapter, docs]) => ({
        id: adapter.toLowerCase(),
        label: adapter,
        documents: sortDocuments(docs, documentSort),
      }));
      break;
    }

    case 'search':
    case 'all':
    default: {
      groups = [
        {
          id: 'all',
          label: '전체 문서',
          documents: sortDocuments(cards, documentSort),
        },
      ];
      break;
    }
  }

  return { groups, totalCount: cards.length };
}

// ── React hook ────────────────────────────────────────────────────────────────

export function useDocumentGroups(enabledWorkAreaIds: string[] = []): DocumentSelectionResult {
  const documentsById = useProjectWorkspaceStore(s => s.documentsById);
  const documentIds = useProjectWorkspaceStore(s => s.documentIds);
  const workAreasById = useProjectWorkspaceStore(s => s.workAreasById);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const assignedWorkAreaIds = useProjectWorkspaceStore(s => s.assignedWorkAreaIds);
  const projectsById = useProjectWorkspaceStore(s => s.projectsById);
  const revision = useProjectWorkspaceStore(s => s.revision);
  const documentViewMode = useWorkspaceDocumentUiStore(s => s.documentViewMode);
  const selectedWorkAreaIds = useWorkspaceDocumentUiStore(s => s.selectedWorkAreaIds);
  const selectedSources = useWorkspaceDocumentUiStore(s => s.selectedSources);
  const deadlineRange = useWorkspaceDocumentUiStore(s => s.deadlineRange);
  const documentSearch = useWorkspaceDocumentUiStore(s => s.documentSearch);
  const documentSort = useWorkspaceDocumentUiStore(s => s.documentSort);

  const effectiveWorkAreaIds = useMemo(() => {
    const project = projectsById[activeProjectId];
    const active = project?.activeWorkAreaIds ?? [];
    if (assignedWorkAreaIds.length === 0) return active;
    return active.filter(id => assignedWorkAreaIds.includes(id));
  }, [activeProjectId, assignedWorkAreaIds, projectsById]);

  return useMemo(
    () =>
      computeDocumentGroups({
        documentsById,
        documentIds,
        workAreasById,
        activeTeamId,
        activeProjectId,
        effectiveWorkAreaIds,
        enabledWorkAreaIds,
        revision,
        documentViewMode,
        selectedWorkAreaIds,
        selectedSources,
        deadlineRange,
        documentSearch,
        documentSort,
      }),
    [
      documentsById,
      documentIds,
      workAreasById,
      activeTeamId,
      activeProjectId,
      effectiveWorkAreaIds,
      enabledWorkAreaIds,
      revision,
      documentViewMode,
      selectedWorkAreaIds,
      selectedSources,
      deadlineRange,
      documentSearch,
      documentSort,
    ],
  );
}
