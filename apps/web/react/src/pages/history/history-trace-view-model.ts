import { useMemo } from 'react';
import type {
  WorkspaceDocumentSnapshotDto,
  WorkspaceGoalSnapshotDto,
  WorkspaceMissionSnapshotDto,
} from '@collab/app-workspace-api';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';

export type HistoryTraceKind = 'document' | 'mission' | 'goal' | 'output';

export interface HistoryGoalTraceView {
  id: string;
  traceId: string;
  missionId: string;
  documentId?: string;
  title: string;
  status: WorkspaceGoalSnapshotDto['status'];
  progress: number;
  assigneeName?: string;
  due?: string;
}

export interface HistoryMissionTraceView {
  id: string;
  traceId: string;
  title: string;
  status: WorkspaceMissionSnapshotDto['status'];
  source: WorkspaceMissionSnapshotDto['source'];
  documentId?: string;
  reportId?: string;
  workAreaLabel: string;
  goals: HistoryGoalTraceView[];
}

export interface HistoryDocumentTraceView {
  id: string;
  traceId: string;
  title: string;
  source: WorkspaceDocumentSnapshotDto['source'];
  dueDate: string;
  icon?: string;
  active: boolean;
  workAreaLabel: string;
  candidateCount: number;
  candidateAnchorIds: string[];
  missions: HistoryMissionTraceView[];
}

export interface HistorySearchResultView {
  id: string;
  traceId: string;
  kind: HistoryTraceKind;
  title: string;
  description: string;
  documentId?: string;
  missionId?: string;
  goalId?: string;
  reportId?: string;
  status?: string;
}

export interface HistoryReaderView {
  selected?: HistorySearchResultView;
  document?: HistoryDocumentTraceView;
  mission?: HistoryMissionTraceView;
  goal?: HistoryGoalTraceView;
  relatedMissions: HistoryMissionTraceView[];
  relatedGoals: HistoryGoalTraceView[];
}

export interface HistoryTraceViewModel {
  unloaded: boolean;
  query: string;
  selectedTraceId?: string;
  documents: HistoryDocumentTraceView[];
  manualMissions: HistoryMissionTraceView[];
  searchResults: HistorySearchResultView[];
  reader: HistoryReaderView;
  totalDocuments: number;
  totalMissions: number;
  totalGoals: number;
  totalOutputs: number;
}

function traceId(kind: HistoryTraceKind, id: string): string {
  return `${kind}:${id}`;
}

function goalProgress(goal: WorkspaceGoalSnapshotDto): number {
  if (goal.status === 'fulfilled') return 100;
  if (goal.status === 'rejected') return 0;
  return Math.max(0, Math.min(100, goal.progress));
}

function goalToView(
  goal: WorkspaceGoalSnapshotDto,
  mission: WorkspaceMissionSnapshotDto,
  usersById: Record<string, { displayName: string }>,
): HistoryGoalTraceView {
  return {
    id: goal.id,
    traceId: traceId('goal', goal.id),
    missionId: mission.id,
    documentId: goal.fromDocId ?? mission.fromDocId,
    title: goal.title,
    status: goal.status,
    progress: goalProgress(goal),
    assigneeName: goal.assigneeId ? usersById[goal.assigneeId]?.displayName : undefined,
    due: goal.due,
  };
}

function missionToView(
  mission: WorkspaceMissionSnapshotDto,
  usersById: Record<string, { displayName: string }>,
  workAreasById: Record<string, { label: string }>,
): HistoryMissionTraceView {
  return {
    id: mission.id,
    traceId: traceId('mission', mission.id),
    title: mission.title,
    status: mission.status,
    source: mission.source,
    documentId: mission.fromDocId,
    reportId: mission.reportId,
    workAreaLabel: mission.workAreaId
      ? (workAreasById[mission.workAreaId]?.label ?? 'Unassigned')
      : 'Project',
    goals: mission.goals
      .slice()
      .sort((a, b) => a.order - b.order)
      .map(goal => goalToView(goal, mission, usersById)),
  };
}

function documentToView(
  document: WorkspaceDocumentSnapshotDto,
  missions: HistoryMissionTraceView[],
  workAreasById: Record<string, { label: string }>,
): HistoryDocumentTraceView {
  return {
    id: document.id,
    traceId: traceId('document', document.id),
    title: document.title,
    source: document.source,
    dueDate: document.dueDate,
    icon: document.icon,
    active: document.active,
    workAreaLabel: workAreasById[document.workAreaId]?.label ?? 'Unassigned',
    candidateCount: document.candidateCount,
    candidateAnchorIds: document.candidateAnchorIds,
    missions,
  };
}

function resultForDocument(document: HistoryDocumentTraceView): HistorySearchResultView {
  return {
    id: `result:${document.traceId}`,
    traceId: document.traceId,
    kind: 'document',
    title: document.title,
    description: `${document.workAreaLabel} · candidates ${document.candidateCount} · missions ${document.missions.length}`,
    documentId: document.id,
    status: document.active ? 'active' : document.source,
  };
}

function resultForMission(mission: HistoryMissionTraceView): HistorySearchResultView {
  return {
    id: `result:${mission.traceId}`,
    traceId: mission.traceId,
    kind: 'mission',
    title: mission.title,
    description: `${mission.workAreaLabel} · goals ${mission.goals.length} · ${mission.source}`,
    documentId: mission.documentId,
    missionId: mission.id,
    status: mission.status,
  };
}

function resultForGoal(
  goal: HistoryGoalTraceView,
  mission: HistoryMissionTraceView,
): HistorySearchResultView {
  return {
    id: `result:${goal.traceId}`,
    traceId: goal.traceId,
    kind: 'goal',
    title: goal.title,
    description: `${mission.title} · ${goal.assigneeName ?? 'unassigned'} · ${goal.progress}%`,
    documentId: goal.documentId,
    missionId: mission.id,
    goalId: goal.id,
    status: goal.status,
  };
}

function resultForOutput(mission: HistoryMissionTraceView): HistorySearchResultView | undefined {
  if (!mission.reportId) return undefined;
  return {
    id: `result:${traceId('output', mission.reportId)}`,
    traceId: traceId('output', mission.reportId),
    kind: 'output',
    title: `Report ${mission.reportId}`,
    description: `${mission.title}에서 생성된 output reference`,
    documentId: mission.documentId,
    missionId: mission.id,
    reportId: mission.reportId,
    status: 'report',
  };
}

function searchResultMatches(result: HistorySearchResultView, query: string): boolean {
  if (!query) return true;
  const haystack = [result.title, result.description, result.kind, result.status, result.reportId]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

export function useHistoryTraceViewModel(
  query: string,
  selectedTraceId?: string,
): HistoryTraceViewModel {
  const revision = useProjectWorkspaceStore(state => state.revision);
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(state => state.activeProjectId);
  const documentIds = useProjectWorkspaceStore(state => state.documentIds);
  const documentsById = useProjectWorkspaceStore(state => state.documentsById);
  const missionIds = useProjectWorkspaceStore(state => state.missionIds);
  const missionsById = useProjectWorkspaceStore(state => state.missionsById);
  const usersById = useProjectWorkspaceStore(state => state.usersById);
  const workAreasById = useProjectWorkspaceStore(state => state.workAreasById);

  return useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const scopedMissions = missionIds
      .map(id => missionsById[id])
      .filter(
        (mission): mission is WorkspaceMissionSnapshotDto =>
          mission !== undefined &&
          mission.teamId === activeTeamId &&
          mission.projectId === activeProjectId,
      )
      .map(mission => missionToView(mission, usersById, workAreasById));

    const missionsByDocumentId = new Map<string, HistoryMissionTraceView[]>();
    const manualMissions: HistoryMissionTraceView[] = [];
    for (const mission of scopedMissions) {
      if (!mission.documentId) {
        manualMissions.push(mission);
        continue;
      }
      if (!missionsByDocumentId.has(mission.documentId)) {
        missionsByDocumentId.set(mission.documentId, []);
      }
      missionsByDocumentId.get(mission.documentId)!.push(mission);
    }

    const documents = documentIds
      .map(id => documentsById[id])
      .filter(
        (document): document is WorkspaceDocumentSnapshotDto =>
          document !== undefined &&
          document.teamId === activeTeamId &&
          document.projectId === activeProjectId,
      )
      .map(document =>
        documentToView(document, missionsByDocumentId.get(document.id) ?? [], workAreasById),
      )
      .sort((a, b) => Number(b.active) - Number(a.active) || a.title.localeCompare(b.title));

    const allResults = [
      ...documents.map(resultForDocument),
      ...scopedMissions.map(resultForMission),
      ...scopedMissions.flatMap(mission => mission.goals.map(goal => resultForGoal(goal, mission))),
      ...scopedMissions
        .map(resultForOutput)
        .filter((result): result is HistorySearchResultView => result !== undefined),
    ];
    const searchResults = allResults.filter(result => searchResultMatches(result, normalizedQuery));

    const selected =
      allResults.find(result => result.traceId === selectedTraceId) ??
      searchResults[0] ??
      allResults[0];
    const selectedMission = selected?.missionId
      ? scopedMissions.find(mission => mission.id === selected.missionId)
      : selected?.kind === 'mission'
        ? scopedMissions.find(mission => mission.traceId === selected.traceId)
        : undefined;
    const selectedGoal =
      selectedMission && selected?.goalId
        ? selectedMission.goals.find(goal => goal.id === selected.goalId)
        : undefined;
    const selectedDocument = selected?.documentId
      ? documents.find(document => document.id === selected.documentId)
      : selected?.kind === 'document'
        ? documents.find(document => document.traceId === selected.traceId)
        : undefined;

    const relatedMissions = selectedDocument
      ? selectedDocument.missions
      : selectedMission
        ? [selectedMission]
        : [];
    const relatedGoals = relatedMissions.flatMap(mission => mission.goals);

    return {
      unloaded: revision === 'unloaded',
      query,
      selectedTraceId: selected?.traceId,
      documents,
      manualMissions,
      searchResults,
      reader: {
        selected,
        document: selectedDocument,
        mission: selectedMission,
        goal: selectedGoal,
        relatedMissions,
        relatedGoals,
      },
      totalDocuments: documents.length,
      totalMissions: scopedMissions.length,
      totalGoals: scopedMissions.reduce((sum, mission) => sum + mission.goals.length, 0),
      totalOutputs: scopedMissions.filter(mission => mission.reportId).length,
    };
  }, [
    activeProjectId,
    activeTeamId,
    documentIds,
    documentsById,
    missionIds,
    missionsById,
    query,
    revision,
    selectedTraceId,
    usersById,
    workAreasById,
  ]);
}
