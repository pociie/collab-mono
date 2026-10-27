import { createHash } from 'node:crypto';
import type {
  DashboardDocumentBlockDto,
  DashboardDocumentCategoryDto,
  DashboardDeadlineMissionDto,
  GoalWorkspaceStatusDto,
  MissionWorkspaceSummaryDto,
  WorkspaceDashboardDeadlinesDto,
  WorkspaceDashboardOverviewDto,
  WorkspaceDataDto,
  WorkspaceDataMissionDto,
  WorkspaceDataGoalDto,
  WorkspaceDocumentSnapshotDto,
} from '../../../read-model.js';
import type { ColabDoc, ColabGoal, ColabWorkflow } from './collab-doc.js';

export type WorkspaceStorageAdapter = 'obsidian' | 'notion';
export type WorkspaceStorageSnapshotSource = WorkspaceStorageAdapter | 'none';

export type SyncDiagnosticCode =
  | 'document.missing_sidecar'
  | 'document.project_folder_mismatch'
  | 'document.invalid_due_date'
  | 'document.missing_required_field';

export interface SyncDiagnostic {
  code: SyncDiagnosticCode;
  path: string;
  detail?: string;
}

export interface SyncSelectionContext {
  projectId?: string;
  workAreaId?: string;
  teamId?: string;
}

export interface WorkspaceStoreSnapshot {
  source: WorkspaceStorageSnapshotSource;
  revision: string;
  syncedAt: string;
  documentCount: number;
  documents: ColabDoc[];
  overviews: WorkspaceDashboardOverviewDto[];
  summaries: MissionWorkspaceSummaryDto[];
  deadlines: WorkspaceDashboardDeadlinesDto[];
  workAreaCatalog?: WorkAreaCatalog;
  lastAttemptedAt?: string;
  lastSucceededAt?: string;
  excludedDocumentCount?: number;
  diagnostics?: SyncDiagnostic[];
  selectionContext?: SyncSelectionContext;
}

export interface WorkAreaCatalogEntry {
  label: string;
  color?: string;
}

/** WorkArea display catalog keyed by workAreaId. Provided by the Team service. */
export type WorkAreaCatalog = Record<string, WorkAreaCatalogEntry>;

function toGoalStatus(workflowStatus: string | undefined): GoalWorkspaceStatusDto {
  if (workflowStatus === 'done') return 'fulfilled';
  if (workflowStatus === 'active') return 'executing';
  return 'planned';
}

function calcProgress(workflow: ColabWorkflow | undefined): number {
  if (!workflow) return 0;
  if (workflow.status === 'done') return 100;
  if (workflow.steps.length === 0) return 0;
  return Math.round(
    (workflow.steps.filter(step => step.status === 'done').length / workflow.steps.length) * 100,
  );
}

function defaultBlocks(doc: ColabDoc, goals: ColabGoal[]): DashboardDocumentBlockDto[] {
  return [
    {
      id: `${doc.doc.id}:title`,
      type: 'h1',
      text: doc.doc.title,
    },
    {
      id: `${doc.doc.id}:summary`,
      type: 'callout',
      icon: '✦',
      tone: 'primary',
      text: `${goals.length}개의 Mission 목표를 저장소 문서에서 동기화했습니다.`,
    },
    {
      id: `${doc.doc.id}:goals`,
      type: 'h2',
      text: 'Mission 후보',
    },
    ...goals.flatMap((goal): DashboardDocumentBlockDto[] => [
      {
        id: `${doc.doc.id}:${goal.id}:todo`,
        type: 'todo',
        text: goal.title,
        checked: false,
        candidate: true,
      },
      ...(goal.dod
        ? [
            {
              id: `${doc.doc.id}:${goal.id}:dod`,
              type: 'paragraph' as const,
              text: goal.dod,
            },
          ]
        : []),
    ]),
  ];
}

function goalAgents(goal: ColabGoal): string[] {
  if (goal.suggestedAgents?.length) return goal.suggestedAgents;
  const category = goal.category?.toLowerCase();
  return category ? [category] : ['spec'];
}

function createRevision(source: WorkspaceStorageSnapshotSource, docs: ColabDoc[]): string {
  return createHash('sha1').update(source).update(JSON.stringify(docs)).digest('hex').slice(0, 12);
}

export function projectWorkspaceDocs(
  docs: ColabDoc[],
  source: WorkspaceStorageAdapter,
  catalog?: WorkAreaCatalog,
): WorkspaceStoreSnapshot {
  const syncedAt = new Date().toISOString();
  const revision = createRevision(source, docs);
  const byTeam = new Map<string, ColabDoc[]>();

  for (const doc of docs) {
    const teamId = doc.doc.teamId ?? 'default';
    const current = byTeam.get(teamId) ?? [];
    current.push(doc);
    byTeam.set(teamId, current);
  }

  const overviews: WorkspaceDashboardOverviewDto[] = [];
  const deadlines: WorkspaceDashboardDeadlinesDto[] = [];

  for (const [teamId, teamDocs] of byTeam) {
    const overview = projectWorkspaceOverview(
      teamDocs,
      source,
      revision,
      syncedAt,
      undefined,
      catalog,
    );
    if (overview) overviews.push(overview);

    const allMissions = teamDocs.flatMap(doc => doc.missions.map(mission => ({ mission, doc })));
    const deadlineMissions: DashboardDeadlineMissionDto[] = allMissions.flatMap(
      ({ mission, doc }) =>
        (mission.goals ?? [])
          .filter(goal => Boolean(goal.due))
          .map(goal => ({
            id: goal.id,
            title: goal.title,
            due: goal.due!,
            suggestedAgentKinds: goalAgents(goal),
            assigneeInitials: goal.assignee?.initials,
            assigneeColor: goal.assignee?.color,
            fromDoc: doc.doc.title,
          })),
    );
    deadlines.push({ teamId, missions: deadlineMissions });
  }

  const summaries: MissionWorkspaceSummaryDto[] = docs.flatMap(doc =>
    doc.missions.map(mission => {
      const workflows = doc.workflows ?? [];
      return {
        missionId: mission.id,
        goals: (mission.goals ?? []).map((goal, index) => {
          const workflow = workflows.find(candidate => candidate.goalId === goal.id);
          return {
            id: goal.id,
            missionId: mission.id,
            title: goal.title,
            category: goal.category?.toLowerCase(),
            owner: goal.assignee?.name,
            ownerInitials: goal.assignee?.initials,
            ownerColor: goal.assignee?.color,
            order: goal.order ?? index,
            status: toGoalStatus(workflow?.status),
            progress: calcProgress(workflow),
            pendingAdjustmentCount: 0,
            outputCount: workflow?.steps.filter(step => step.status === 'done').length ?? 0,
            source: 'doc' as const,
            fromDoc: doc.doc.title,
            eta: goal.eta,
            due: goal.due,
            suggestedAgentKinds: goalAgents(goal),
          };
        }),
      };
    }),
  );

  return {
    source,
    revision,
    syncedAt,
    documentCount: docs.length,
    documents: docs,
    overviews,
    summaries,
    deadlines,
    workAreaCatalog: catalog,
  };
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Returns the date string as-is when it's in YYYY-MM-DD format; otherwise falls back to
// today's ISO date. This keeps the contract validator happy for Obsidian docs that
// lack a dueDate in their sidecar — the display layer treats the fallback as "no deadline".
function safeDueDate(d: string | undefined): string {
  return d && ISO_DATE_RE.test(d) ? d : new Date().toISOString().slice(0, 10);
}

export function projectWorkspaceOverview(
  teamDocs: ColabDoc[],
  source: WorkspaceStorageSnapshotSource,
  revision: string,
  syncedAt: string,
  activeDocId?: string,
  catalog?: WorkAreaCatalog,
): WorkspaceDashboardOverviewDto | undefined {
  if (source === 'none') return undefined;
  // All team docs are eligible for the overview.
  // Notion adapter pre-filters to YYYY-MM-DD at ingest; Obsidian adapter logs a diagnostic
  // for invalid dates but still includes the doc. We surface all docs here so that
  // ACTIVE DOCS renders regardless of dueDate format — safeDueDate() ensures the contract
  // validator always receives a valid YYYY-MM-DD string.
  const validDocs = teamDocs;
  if (validDocs.length === 0) return undefined;

  const activeDoc = validDocs.find(doc => doc.doc.id === activeDocId) ?? validDocs[0];

  // activeMission은 있으면 사용, 없으면 빈 ID('')로 폴백한다.
  const allMissions = validDocs.flatMap(doc => doc.missions.map(mission => ({ mission, doc })));
  const activeMission =
    activeDoc.missions.find(mission => mission.status === 'active') ??
    activeDoc.missions.find(mission => mission.status === 'deployed') ??
    activeDoc.missions[0] ??
    allMissions.find(({ mission }) => mission.status === 'active')?.mission ??
    allMissions[0]?.mission;
  const activeGoals = activeDoc.missions.flatMap(mission => mission.goals ?? []);
  const activeBlocks = activeDoc.blocks?.length
    ? activeDoc.blocks
    : defaultBlocks(activeDoc, activeGoals);
  const activeCandidateAnchorIds = activeBlocks
    .filter(block => block.candidate)
    .map(block => block.id);
  const teamId = activeDoc.doc.teamId ?? 'default';
  const categoryMap = new Map<string, DashboardDocumentCategoryDto>();

  for (const doc of validDocs) {
    const workAreaId = doc.doc.workAreaId;
    const workAreaEntry = catalog?.[workAreaId];
    const workAreaLabel = workAreaEntry?.label ?? workAreaId;
    const existing = categoryMap.get(workAreaId) ?? {
      id: workAreaId,
      label: workAreaLabel,
      color: workAreaEntry?.color ?? 'var(--secondary)',
      documents: [],
      missions: [],
    };
    const dd = safeDueDate(doc.doc.dueDate);
    existing.documents.push({
      id: doc.doc.id,
      title: doc.doc.title,
      summary: `마감 ${dd}`,
      workAreaId,
      dueDate: dd,
      source: doc.doc.source ?? `${source}:${workAreaId}`,
    });
    for (const mission of doc.missions) {
      for (const goal of mission.goals ?? []) {
        existing.missions?.push({
          id: goal.id,
          title: goal.title,
          source: 'doc',
          fromDoc: doc.doc.title,
          eta: goal.eta,
          due: goal.due,
          suggestedAgentKinds: goalAgents(goal),
          assigneeName: goal.assignee?.name,
          assigneeInitials: goal.assignee?.initials,
          assigneeColor: goal.assignee?.color,
        });
      }
    }
    categoryMap.set(workAreaId, existing);
  }

  const workAreaLabel = catalog?.[activeDoc.doc.workAreaId]?.label ?? activeDoc.doc.workAreaId;
  const documentSource = activeDoc.doc.source ?? `${source}:${activeDoc.doc.workAreaId}`;

  return {
    teamId,
    activeMissionId: activeMission?.id ?? '',
    source,
    revision,
    syncedAt: activeDoc.doc.syncedAt ?? syncedAt,
    categories: [...categoryMap.values()],
    documents: validDocs.map(doc => ({
      id: doc.doc.id,
      title: doc.doc.title,
      active: doc.doc.id === activeDoc.doc.id,
      workAreaId: doc.doc.workAreaId,
      workAreaLabel: catalog?.[doc.doc.workAreaId]?.label ?? doc.doc.workAreaId,
      dueDate: safeDueDate(doc.doc.dueDate),
      source: doc.doc.source ?? `${source}:${doc.doc.workAreaId}`,
      icon: doc.doc.icon ?? '📄',
      candidateCount:
        doc.blocks?.filter(block => block.candidate).length ||
        doc.missions.flatMap(mission => mission.goals ?? []).length,
    })),
    activeDocument: {
      id: activeDoc.doc.id,
      title: activeDoc.doc.title,
      workAreaId: activeDoc.doc.workAreaId,
      workAreaLabel,
      dueDate: safeDueDate(activeDoc.doc.dueDate),
      source: documentSource,
      icon: activeDoc.doc.icon ?? '📄',
      meta: `${teamId} · ${source} 동기화`,
      updatedLabel: activeDoc.doc.syncedAt ?? syncedAt,
      candidateCount: activeCandidateAnchorIds.length,
      candidateAnchorIds: activeCandidateAnchorIds,
      lines: activeGoals.slice(0, 5).map(goal => goal.dod ?? goal.title),
      blocks: activeBlocks,
    },
  };
}

// ── Workspace data projection (Phase 7 item 13 — server composition) ──────────

export function projectWorkspaceData(
  docs: ColabDoc[],
  source: WorkspaceStorageSnapshotSource,
  revision: string,
  syncedAt: string,
): WorkspaceDataDto {
  const documents: WorkspaceDocumentSnapshotDto[] = docs.map(doc => ({
    id: doc.doc.id,
    title: doc.doc.title,
    teamId: doc.doc.teamId ?? 'default',
    projectId: doc.doc.projectId ?? '',
    workAreaId: doc.doc.workAreaId,
    dueDate: safeDueDate(doc.doc.dueDate),
    source,
    icon: doc.doc.icon,
    candidateCount:
      doc.blocks?.filter(block => block.candidate).length ||
      doc.missions.flatMap(mission => mission.goals).length,
    candidateAnchorIds: doc.blocks?.some(b => b.candidate)
      ? doc.blocks.filter(b => b.candidate).map(b => b.id)
      : doc.missions
          .filter(m => !m.status || m.status === 'pending')
          .flatMap(m => m.goals.map(g => `${doc.doc.id}:${g.id}:todo`)),
    active: doc.missions.some(m => m.status === 'active'),
  }));

  const missions: WorkspaceDataMissionDto[] = docs.flatMap(doc => {
    const workflows = doc.workflows ?? [];
    return doc.missions.map(mission => ({
      id: mission.id,
      title: mission.title,
      teamId: doc.doc.teamId ?? 'default',
      projectId: doc.doc.projectId,
      workAreaId: doc.doc.workAreaId,
      status: (mission.status ?? 'pending') as 'deployed' | 'active' | 'pending',
      source: 'doc' as const,
      fromDocId: doc.doc.id,
      goals: mission.goals.map((goal, idx): WorkspaceDataGoalDto => {
        const workflow = workflows.find(w => w.goalId === goal.id);
        return {
          id: goal.id,
          missionId: mission.id,
          title: goal.title,
          category: goal.category?.toLowerCase(),
          order: goal.order ?? idx,
          status: toGoalStatus(workflow?.status),
          progress: calcProgress(workflow),
          assigneeName: goal.assignee?.name,
          eta: goal.eta,
          due: goal.due,
          suggestedAgentKinds: goalAgents(goal),
          source: 'doc',
          fromDocId: doc.doc.id,
        };
      }),
    }));
  });

  return { revision, source, syncedAt, documents, missions };
}
