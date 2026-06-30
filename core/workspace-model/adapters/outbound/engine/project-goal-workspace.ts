import {
  createDocumentHierarchyReader,
  type PreparedDocumentGraph,
} from '@collab/engine';
import type {
  AdjustmentInteraction as AstAdjustmentInteraction,
  AdjustmentOption as AstAdjustmentOption,
  AdjustmentArtifact as AstAdjustmentArtifact,
  AdjustmentRequestAny as AstAdjustmentRequest,
} from '@collab/engine';
import type { GoalWorkspaceReader } from '../../../application/ports/outbound/goal-workspace-reader.js';
import type { GoalWorkspaceSeed, GoalWorkspace, MissionGoalsWorkspace } from '../../../domain/goal-workspace/goal-workspace.js';
import type { GoalAchievementStatus, GoalWorkflowExecution, WorkflowStep } from '../../../domain/workflow/workflow-execution.js';
import type { WorkflowOutput } from '../../../domain/workflow/workflow-output.js';
import type { AdjustmentRequest } from '../../../domain/workflow/adjustment-request.js';
import type { AdjustmentInteraction, AdjustmentOption } from '../../../domain/workflow/adjustment-interaction.js';
import { createGetGoalWorkspaceUseCase } from '../../../application/use-cases/get-goal-workspace-use-case.js';
import { createGetMissionGoalsWorkspaceUseCase } from '../../../application/use-cases/get-mission-goals-workspace-use-case.js';
import type { GoalWorkspaceCache } from '../../../domain/goal-workspace/goal-workspace-feedback-cache.js';

// D4 파이프라인 — 대안 B: chat.SubmitAdjustment가 기록한 feedback을 goal projection에 merge
// InMemoryShareSessionStore 또는 동일 인터페이스를 구현하는 어떤 store든 주입 가능
// Phase 3 이후: GoalWorkspaceCache가 SessionStoreBridge를 구조적으로 대체한다
export type SessionStoreBridge = {
  getFeedback(adjustmentRequestId: string): Array<{
    responderId: string;
    response:
      | { kind: 'option_selected'; optionId: string }
      | { kind: 'form_submitted'; answers: Record<string, string> };
    recordedAt: Date;
  }>;
};

export type CreateGoalWorkspaceInput = {
  prepared: PreparedDocumentGraph;
  missionId: string;
  goalId: string;
  outputsByStepId?: Record<string, WorkflowOutput[]>;
  /** @deprecated Phase 3 이후: cache를 사용하면 sessionStore 불필요 */
  sessionStore?: SessionStoreBridge;
  /** Phase 3: EventBus 기반 캐시. 제공 시 캐시 hit 시 재프로젝션 스킵.
   *  GoalWorkspaceCache는 SessionStoreBridge 인터페이스를 구조적으로 만족하므로
   *  피드백 데이터 소스로도 사용된다. */
  cache?: GoalWorkspaceCache;
};

export type CreateMissionGoalsWorkspaceInput = {
  prepared: PreparedDocumentGraph;
  missionId: string;
  outputsByStepId?: Record<string, WorkflowOutput[]>;
  /** @deprecated Phase 3 이후: cache를 사용하면 sessionStore 불필요 */
  sessionStore?: SessionStoreBridge;
  cache?: GoalWorkspaceCache;
};

// engine AST 상태값 → GoalAchievementStatus 변환
const mapStatus = (astStatus: string): GoalAchievementStatus => {
  switch (astStatus) {
    case 'running':          return 'executing';
    case 'waiting_feedback': return 'decision_pending';
    case 'done':             return 'fulfilled';
    default:                 return astStatus as GoalAchievementStatus;
  }
};

// ── artifact 변환 헬퍼 ───────────────────────────────────────────────

const artifactKind = (artifact: AstAdjustmentArtifact): WorkflowOutput['kind'] => {
  switch (artifact.kind) {
    case 'image':     return 'image';
    case 'code':      return 'code';
    case 'diff':      return 'diff';
    case 'test_case': return 'test_case';
    default:          return 'text';
  }
};

const artifactPreview = (artifact: AstAdjustmentArtifact): string | undefined => {
  if (
    artifact.kind === 'code'
    || artifact.kind === 'diff'
    || artifact.kind === 'text'
  ) return artifact.content;
  return undefined;
};

const artifactRef = (artifact: AstAdjustmentArtifact): string | undefined => {
  if (artifact.ref) return artifact.ref;
  if (artifact.kind === 'image') return artifact.url;
  if (artifact.kind === 'diff') return artifact.patchRef ?? artifact.afterRef;
  return undefined;
};

const toArtifactOutput = (
  artifact: AstAdjustmentArtifact,
  fallbackId: string,
): WorkflowOutput => ({
  id: artifact.id ?? fallbackId,
  label: artifact.label ?? artifact.kind,
  kind: artifactKind(artifact),
  preview: artifactPreview(artifact),
  ref: artifactRef(artifact),
  source: 'adjustment_artifact',
});

const toAdjustmentOption = (
  requestId: string,
  option: AstAdjustmentOption,
  index: number,
): AdjustmentOption => ({
  id: option.id,
  label: option.label,
  shortLabel: option.shortLabel,
  description: option.description,
  rationale: option.rationale,
  tags: option.tags,
  criteria: option.criteria,
  artifacts: (option.artifacts ?? []).map((artifact, ai) =>
    toArtifactOutput(artifact, `${requestId}-option-${index + 1}-artifact-${ai + 1}`)
  ),
});

const toAdjustmentInteraction = (
  requestId: string,
  interaction: AstAdjustmentInteraction | undefined,
): AdjustmentInteraction | undefined => {
  if (!interaction) return undefined;
  if (interaction.kind === 'qa_review') {
    return {
      kind: 'qa_review',
      items: interaction.items.map((item, ii) => ({
        id: item.id,
        label: item.label,
        description: item.description,
        priority: item.priority,
        artifacts: (item.artifacts ?? []).map((artifact, ai) =>
          toArtifactOutput(artifact, `${requestId}-review-${ii + 1}-artifact-${ai + 1}`)
        ),
      })),
    };
  }
  if (interaction.kind === 'form') {
    return {
      kind: 'form',
      fields: interaction.fields.map((field) => ({
        id: field.id,
        label: field.label,
        input: field.input,
        placeholder: field.placeholder,
        required: field.required,
        options: (field.options ?? []).map((opt, oi) =>
          toAdjustmentOption(requestId, opt, oi)
        ),
      })),
    };
  }
  return {
    kind: interaction.kind,
    options: interaction.options.map((opt, oi) =>
      toAdjustmentOption(requestId, opt, oi)
    ),
  };
};

const toAdjustmentRequest = (
  prepared: PreparedDocumentGraph,
  request: AstAdjustmentRequest,
  sessionStore?: SessionStoreBridge,
): AdjustmentRequest => {
  const astFeedback = prepared.doc.shareSessions
    .filter((session) => session.adjustmentRequestId === request.id)
    .flatMap((session) => session.feedback);

  // D4 파이프라인: InMemoryShareSessionStore에서 추가 feedback merge
  const storeFeedback = sessionStore?.getFeedback(request.id).map((entry, i) => ({
    id: `store-${request.id}-${i}`,
    author: entry.responderId,
    status: 'resolved' as const,
    body: entry.response.kind === 'option_selected'
      ? `option: ${entry.response.optionId}`
      : `form: ${Object.entries(entry.response.answers).map(([k, v]) => `${k}=${v}`).join(', ')}`,
    selectedOptionId: entry.response.kind === 'option_selected'
      ? entry.response.optionId
      : undefined,
  })) ?? [];

  const feedback = [...astFeedback, ...storeFeedback];
  const resolvedByStore = storeFeedback.length > 0;

  return {
    id: request.id,
    goalId: request.goalId,
    missionId: request.missionId,
    workflowId: request.workflowId,
    stepId: request.stepId,
    promptTemplateId: request.promptTemplateId,
    agentId: request.requestedBy.agentId,
    category: request.category,
    type: request.type,
    status: resolvedByStore ? 'resolved' : request.status,
    title: request.title,
    question: request.question,
    options: request.options.map((opt, oi) => toAdjustmentOption(request.id, opt, oi)),
    interaction: toAdjustmentInteraction(request.id, request.interaction),
    feedback,
    blocking: request.blocking ?? false,
    provenance: request.provenance,
  };
};

// ── GoalWorkflowExecution 투영 ────────────────────────────────────────

const toGoalWorkflowExecution = (
  prepared: PreparedDocumentGraph,
  workflowId: string,
  outputsByStepId: Record<string, WorkflowOutput[]>,
  sessionStore?: SessionStoreBridge,
): GoalWorkflowExecution => {
  const workflow = prepared.doc.workflows.find((w) => w.id === workflowId);
  if (!workflow) throw new Error(`Workflow not found: ${workflowId}`);

  const allDecisions = prepared.doc.adjustmentRequests
    .filter((r) => r.workflowId === workflow.id)
    .map((r) => toAdjustmentRequest(prepared, r, sessionStore));

  const decisionsByStepId = allDecisions.reduce<Record<string, AdjustmentRequest[]>>(
    (acc, r) => {
      if (!r.stepId) return acc;
      acc[r.stepId] = [...(acc[r.stepId] ?? []), r];
      return acc;
    },
    {},
  );

  const steps: WorkflowStep[] = workflow.steps.map((step) => {
    const template = step.promptTemplateId
      ? prepared.doc.promptTemplates.find((t) => t.id === step.promptTemplateId)
      : undefined;

    return {
      id: step.id,
      agent: step.agent,
      status: mapStatus(step.status),
      promptTemplate: template
        ? {
          id: template.id,
          title: template.title,
          agent: template.agent,
          category: template.category,
          purpose: template.purpose,
        }
        : undefined,
      outputs: outputsByStepId[step.id] ?? [],
      pendingDecisions: decisionsByStepId[step.id] ?? [],
    };
  });

  return {
    id: workflow.id,
    goalId: workflow.goalId,
    missionId: workflow.missionId,
    status: mapStatus(workflow.status),
    primaryAgent: workflow.primaryAgent,
    steps,
    pendingDecisions: allDecisions,
  };
};

// ── GoalWorkspaceReader 구현 (engine 연동) ────────────────────────────

const createEngineGoalWorkspaceReader = (
  prepared: PreparedDocumentGraph,
  sessionStore?: SessionStoreBridge,
): GoalWorkspaceReader => ({
  readGoalSeed(goalId, missionId): GoalWorkspaceSeed {
    const mission = prepared.doc.missions.find((m) => m.id === missionId);
    const goal    = mission?.goals.find((g) => g.id === goalId);

    if (!mission) throw new Error(`Mission not found: ${missionId}`);
    if (!goal)    throw new Error(`Goal not found: ${goalId}`);

    const hierarchy  = createDocumentHierarchyReader(prepared.graph);
    hierarchy.requireVertex(missionId, 'Mission');
    const goalVertex = hierarchy.requireVertex(goalId, 'Goal');
    if (goalVertex.parentId !== missionId) {
      throw new Error(`Goal "${goalId}" does not belong to Mission "${missionId}"`);
    }

    return {
      id:       goal.id,
      missionId: mission.id,
      title:    goal.title ?? '',
      category: goal.category,
      dod:      goal.dod,
      owner:    goal.owner,
      order:    goal.order ?? goal.vertexHierarchy.order ?? 0,
    };
  },

  readExecutionHistory(goalId, outputsByStepId = {}) {
    const goal = prepared.doc.missions
      .flatMap((m) => m.goals)
      .find((g) => g.id === goalId);
    if (!goal) return undefined;

    const workflowId = goal.agentWorkflow?.workflowId
      ?? prepared.doc.workflows.find((w) => w.goalId === goal.id)?.id;
    if (!workflowId) return undefined;

    return toGoalWorkflowExecution(prepared, workflowId, outputsByStepId, sessionStore);
  },

  readOrderedGoalIds(missionId): string[] {
    const mission = prepared.doc.missions.find((m) => m.id === missionId);
    if (!mission) throw new Error(`Mission not found: ${missionId}`);

    const hierarchy   = createDocumentHierarchyReader(prepared.graph);
    hierarchy.requireVertex(missionId, 'Mission');
    const goalVertices = hierarchy.getChildrenOfType(missionId, 'Goal');

    if (goalVertices.length !== mission.goals.length) {
      throw new Error(
        `Mission "${missionId}" hierarchy does not match its Goal declarations`
      );
    }

    return goalVertices.map((v) => v.vertexId);
  },
});

// ── Composition Root ─────────────────────────────────────────────────

export const createGoalWorkspace = ({
  prepared,
  missionId,
  goalId,
  outputsByStepId,
  sessionStore,
  cache,
}: CreateGoalWorkspaceInput): GoalWorkspace => {
  // Phase 3: cache hit — 무효화되지 않은 캐시가 있으면 재프로젝션 스킵
  const cached = cache?.get(goalId);
  if (cached) return cached;

  // cache를 피드백 소스로 우선 사용 (SessionStoreBridge 구조 호환)
  const feedbackSource = cache ?? sessionStore;
  const reader  = createEngineGoalWorkspaceReader(prepared, feedbackSource);
  const useCase = createGetGoalWorkspaceUseCase(reader);
  const workspace = useCase.execute({ missionId, goalId, outputsByStepId });

  // 프로젝션 결과를 캐시에 저장
  cache?.set(goalId, workspace);
  return workspace;
};

export const createMissionGoalsWorkspace = ({
  prepared,
  missionId,
  outputsByStepId,
  sessionStore,
  cache,
}: CreateMissionGoalsWorkspaceInput): MissionGoalsWorkspace => {
  // 미션 단위 조회는 개별 goal 캐시를 순서대로 활용한다
  const feedbackSource = cache ?? sessionStore;
  const reader  = createEngineGoalWorkspaceReader(prepared, feedbackSource);
  const useCase = createGetMissionGoalsWorkspaceUseCase(reader);
  const result  = useCase.execute({ missionId, outputsByStepId });

  // 각 goal 결과를 캐시에 저장
  if (cache) {
    result.goals.forEach(g => cache.set(g.id, g));
  }
  return result;
};
