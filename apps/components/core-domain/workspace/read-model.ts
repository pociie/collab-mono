import { createHash } from 'node:crypto';

export type ColabMissionStatus = 'deployed' | 'active' | 'pending';
export type ColabWorkflowStatus = 'done' | 'active' | 'pending';

export interface ColabGoal {
  id: string;
  title: string;
  category: string;
  dod?: string;
  order: number;
  agentWorkflow?: { workflowId: string };
  due?: string;
  eta?: string;
  suggestedAgents?: string[];
  assignee?: {
    name: string;
    initials?: string;
    color?: string;
  };
}

export interface ColabMission {
  id: string;
  title: string;
  status?: ColabMissionStatus;
  sourceAnchor?: string;
  previous?: string[];
  goals: ColabGoal[];
}

export interface ColabStep {
  id: string;
  agent?: string;
  status: ColabWorkflowStatus;
}

export interface ColabWorkflow {
  id: string;
  goalId: string;
  missionId: string;
  status: ColabWorkflowStatus;
  primaryAgent?: string;
  steps: ColabStep[];
}

export interface ColabDoc {
  version: number;
  doc: {
    id: string;
    source?: string;
    title: string;
    projectId: string;
    workAreaId: string;
    dueDate: string;
    bodyFormat?: string;
    syncedAt?: string;
    icon?: string;
    teamId?: string;
  };
  missions: ColabMission[];
  workflows?: ColabWorkflow[];
  blocks?: {
    id: string;
    type:
      | 'h1'
      | 'h2'
      | 'h3'
      | 'h4'
      | 'h5'
      | 'h6'
      | 'paragraph'
      | 'bullet'
      | 'list'
      | 'callout'
      | 'todo'
      | 'code'
      | 'table'
      | 'divider'
      | 'mission'
      | 'raw';
    text: string;
    markdown?: string;
    ordered?: boolean;
    items?: string[];
    language?: string;
    icon?: string;
    tone?: 'default' | 'primary' | 'warn';
    checked?: boolean;
    candidate?: boolean;
  }[];
}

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

export interface WorkAreaCatalogEntry {
  label: string;
  color?: string;
}

export type WorkAreaCatalog = Record<string, WorkAreaCatalogEntry>;

export type WorkflowOutput = {
  readonly id: string;
  readonly label: string;
  readonly kind: 'document' | 'design' | 'image' | 'code' | 'diff' | 'test_case' | 'text' | 'link';
  readonly preview?: string;
  readonly ref?: string;
  readonly source: 'workflow_step' | 'adjustment_artifact';
};

export type AdjustmentOption = {
  readonly id: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly description?: string;
  readonly rationale?: string;
  readonly tags?: string[];
  readonly criteria?: string[];
  readonly artifacts: WorkflowOutput[];
};

export type AdjustmentReviewItem = {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly priority?: 'low' | 'normal' | 'high';
  readonly artifacts: WorkflowOutput[];
};

export type AdjustmentField = {
  readonly id: string;
  readonly label: string;
  readonly input: 'text' | 'textarea' | 'select';
  readonly placeholder?: string;
  readonly required?: boolean;
  readonly options: AdjustmentOption[];
};

export type AdjustmentInteraction =
  | { kind: 'single_select'; options: AdjustmentOption[] }
  | { kind: 'visual_select'; options: AdjustmentOption[] }
  | { kind: 'code_direction'; options: AdjustmentOption[] }
  | { kind: 'qa_review'; items: AdjustmentReviewItem[] }
  | { kind: 'form'; fields: AdjustmentField[] };

export type AdjustmentStatus = 'draft' | 'shared' | 'waiting_feedback' | 'resolved' | 'rejected';

export type AdjustmentFeedback = {
  readonly id: string;
  readonly author: string;
  readonly role?: string;
  readonly status: 'comment' | 'decision' | 'resolved';
  readonly body: string;
  readonly selectedOptionId?: string;
};

export type AdjustmentRequest = {
  id: string;
  goalId: string;
  missionId: string;
  workflowId: string;
  stepId?: string;
  promptTemplateId: string;
  agentId: string;
  category: string;
  type: string;
  status: AdjustmentStatus;
  title: string;
  question: string;
  options: AdjustmentOption[];
  interaction?: AdjustmentInteraction;
  feedback: AdjustmentFeedback[];
  blocking: boolean;
  provenance?: {
    promptRunId: string;
    schemaVersion: number;
    parserVersion: string;
  };
};

export type GoalAchievementStatus =
  | 'planned'
  | 'executing'
  | 'decision_pending'
  | 'fulfilled'
  | 'rejected';

export type PromptTemplateSummary = {
  id: string;
  title: string;
  agent: string;
  category: string;
  purpose: string;
};

export type WorkflowStep = {
  id: string;
  agent: string;
  status: GoalAchievementStatus;
  promptTemplate?: PromptTemplateSummary;
  outputs: WorkflowOutput[];
  pendingDecisions: AdjustmentRequest[];
};

export type GoalWorkflowExecution = {
  id: string;
  goalId: string;
  missionId: string;
  status: GoalAchievementStatus;
  primaryAgent: string;
  steps: WorkflowStep[];
  pendingDecisions: AdjustmentRequest[];
};

export type GoalOutput = WorkflowOutput & {
  workflowId?: string;
  stepId?: string;
};

export type GoalWorkspaceSummary = {
  primaryAgent?: string;
  workflowStepCount: number;
  completedStepCount: number;
  outputCount: number;
  pendingAdjustmentCount: number;
  blockingAdjustmentCount: number;
};

export type GoalWorkspace = {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  dod?: string;
  owner?: string;
  order: number;
  status: GoalAchievementStatus;
  progress: number;
  executionHistory?: GoalWorkflowExecution;
  outputs: GoalOutput[];
  pendingDecisions: AdjustmentRequest[];
  summary: GoalWorkspaceSummary;
};

export type MissionGoalsWorkspace = {
  missionId: string;
  goals: GoalWorkspace[];
  goalsById: Record<string, GoalWorkspace>;
};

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

export interface PersonalContextSnapshotDto {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  role?: string;
  slotPluginMap: Record<string, string[]>;
}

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
  candidateAnchorIds: string[];
  active: boolean;
}

export type MissionStatusDto = 'deployed' | 'active' | 'pending';

export type GoalStatusDto = 'planned' | 'executing' | 'decision_pending' | 'fulfilled' | 'rejected';

export interface WorkspaceGoalSnapshotDto {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  order: number;
  status: GoalStatusDto;
  progress: number;
  assigneeId?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds: string[];
  source?: 'doc' | 'manual';
  fromDocId?: string;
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
  goals: WorkspaceGoalSnapshotDto[];
}

export interface ProjectWorkspaceSnapshotDto {
  revision: string;
  source: 'obsidian' | 'notion';
  syncedAt: string;
  diagnostics?: WorkspaceSyncDiagnosticDto[];
  documents: WorkspaceDocumentSnapshotDto[];
  missions: WorkspaceMissionSnapshotDto[];
  activeDocumentId?: string;
  users: UserSnapshotDto[];
  teams: TeamSnapshotDto[];
  memberships: MembershipSnapshotDto[];
  projects: ProjectSnapshotDto[];
  workAreas: WorkAreaSnapshotDto[];
  personalContext: PersonalContextSnapshotDto;
}

export interface DashboardDocumentDto {
  id: string;
  title: string;
  active: boolean;
  workAreaId: string;
  workAreaLabel: string;
  dueDate: string;
  source: string;
  icon?: string;
  candidateCount?: number;
}

export interface DashboardMissionCardDto {
  id: string;
  title: string;
  source: 'doc' | 'manual';
  fromDoc?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds: string[];
  assigneeName?: string;
  assigneeInitials?: string;
  assigneeColor?: string;
}

export interface DashboardDocumentCategoryDto {
  id: string;
  label: string;
  color: string;
  documents: {
    id: string;
    title: string;
    summary: string;
    workAreaId: string;
    dueDate: string;
    source: string;
  }[];
  missions?: DashboardMissionCardDto[];
}

export type DashboardDocumentBlockType =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'paragraph'
  | 'bullet'
  | 'list'
  | 'callout'
  | 'todo'
  | 'code'
  | 'table'
  | 'divider'
  | 'mission'
  | 'raw'
  | 'meta';

export interface DashboardDocumentBlockDto {
  id: string;
  type: DashboardDocumentBlockType;
  text: string;
  markdown?: string;
  ordered?: boolean;
  items?: string[];
  language?: string;
  icon?: string;
  tone?: 'default' | 'primary' | 'warn';
  checked?: boolean;
  candidate?: boolean;
  extracted?: boolean;
}

export interface DashboardActiveDocumentDto {
  id: string;
  title: string;
  workAreaId: string;
  workAreaLabel: string;
  dueDate: string;
  source: string;
  meta: string;
  candidateCount: number;
  candidateAnchorIds?: string[];
  lines: string[];
  icon?: string;
  updatedLabel?: string;
  blocks?: DashboardDocumentBlockDto[];
}

export interface WorkspaceDashboardOverviewDto {
  teamId: string;
  activeMissionId: string;
  categories: DashboardDocumentCategoryDto[];
  documents: DashboardDocumentDto[];
  activeDocument: DashboardActiveDocumentDto;
  source?: 'obsidian' | 'notion';
  revision?: string;
  syncedAt?: string;
}

export type DashboardDocumentView = DashboardDocumentDto;
export type DashboardDocumentCategoryView = DashboardDocumentCategoryDto;
export type DashboardActiveDocumentView = DashboardActiveDocumentDto;
export type WorkspaceDashboardOverviewView = WorkspaceDashboardOverviewDto;

export interface WorkspaceDashboardOverviewReader {
  read(teamId: string, activeDocId?: string): Promise<WorkspaceDashboardOverviewView | undefined>;
}

export interface DashboardDeadlineMissionDto {
  id: string;
  title: string;
  due: string;
  suggestedAgentKinds: string[];
  assigneeInitials?: string;
  assigneeColor?: string;
  fromDoc?: string;
}

export interface WorkspaceDashboardDeadlinesDto {
  teamId: string;
  missions: DashboardDeadlineMissionDto[];
}

export type DashboardDeadlineMissionView = DashboardDeadlineMissionDto;
export type WorkspaceDashboardDeadlineView = WorkspaceDashboardDeadlinesDto;

export interface WorkspaceDashboardDeadlineReader {
  read(teamId: string): Promise<WorkspaceDashboardDeadlineView | undefined>;
}

export type GoalWorkspaceStatusDto = GoalStatusDto;

export interface GoalWorkspaceSummaryDto {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  owner?: string;
  order: number;
  status: GoalWorkspaceStatusDto;
  progress: number;
  pendingAdjustmentCount: number;
  outputCount: number;
  source?: 'doc' | 'manual';
  fromDoc?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds?: string[];
  ownerInitials?: string;
  ownerColor?: string;
}

export interface MissionWorkspaceSummaryDto {
  missionId: string;
  goals: GoalWorkspaceSummaryDto[];
}

export type MissionGoalSummaryView = GoalWorkspaceSummaryDto;
export type MissionWorkspaceSummaryView = MissionWorkspaceSummaryDto;

export interface MissionWorkspaceSummaryReader {
  read(missionId: string): Promise<MissionWorkspaceSummaryView | undefined>;
}

export interface WorkspaceDataGoalDto {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  order: number;
  status: GoalStatusDto;
  progress: number;
  assigneeId?: string;
  assigneeName?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds: string[];
  source?: 'doc' | 'manual';
  fromDocId?: string;
  detail?: WorkspaceMissionDetailDto;
}

export interface WorkspaceMissionDetailDto {
  purpose?: string;
  deliverable?: string;
  dependencies?: string;
  completionCriteria?: string;
  validation?: string;
  stopConditions?: string;
}

export interface WorkspaceDataMissionDto {
  id: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId?: string;
  status: MissionStatusDto;
  source: 'doc' | 'manual';
  fromDocId?: string;
  reportId?: string;
  detail?: WorkspaceMissionDetailDto;
  goals: WorkspaceDataGoalDto[];
}

export interface WorkspaceDataDto {
  revision: string;
  source: 'obsidian' | 'notion' | 'none';
  syncedAt: string;
  diagnostics?: WorkspaceSyncDiagnosticDto[];
  documents: WorkspaceDocumentSnapshotDto[];
  missions: WorkspaceDataMissionDto[];
  activeDocumentId?: string;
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
  const validDocs = teamDocs;
  if (validDocs.length === 0) return undefined;

  const activeDoc = validDocs.find(doc => doc.doc.id === activeDocId) ?? validDocs[0];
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
    const dueDate = safeDueDate(doc.doc.dueDate);
    existing.documents.push({
      id: doc.doc.id,
      title: doc.doc.title,
      summary: `마감 ${dueDate}`,
      workAreaId,
      dueDate,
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
    candidateAnchorIds: doc.blocks?.some(block => block.candidate)
      ? doc.blocks.filter(block => block.candidate).map(block => block.id)
      : doc.missions
          .filter(mission => !mission.status || mission.status === 'pending')
          .flatMap(mission => mission.goals.map(goal => `${doc.doc.id}:${goal.id}:todo`)),
    active: doc.missions.some(mission => mission.status === 'active'),
  }));

  const missions: WorkspaceDataMissionDto[] = docs.flatMap(doc => {
    const workflows = doc.workflows ?? [];
    return doc.missions.map(mission => ({
      id: mission.id,
      title: mission.title,
      teamId: doc.doc.teamId ?? 'default',
      projectId: doc.doc.projectId,
      workAreaId: doc.doc.workAreaId,
      status: (mission.status ?? 'pending') as MissionStatusDto,
      source: 'doc' as const,
      fromDocId: doc.doc.id,
      goals: mission.goals.map((goal, index): WorkspaceDataGoalDto => {
        const workflow = workflows.find(candidate => candidate.goalId === goal.id);
        return {
          id: goal.id,
          missionId: mission.id,
          title: goal.title,
          category: goal.category?.toLowerCase(),
          order: goal.order ?? index,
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
