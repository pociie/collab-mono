import {
  createDocumentHierarchyReader,
  createDocumentSequenceReader,
  type AdjustmentArtifact,
  type AdjustmentRequestAny,
  type AgentWorkflow,
  type Goal,
  type PreparedDocumentGraph,
  type VertexHierarchy,
} from '@collab/engine';
import type { Evidence, EvidenceKind } from '../../../domain/evidence/evidence.js';
import type { ReportSection } from '../../../domain/report/report-section.js';
import type {
  GoalSnapshot,
  SnapshotHierarchy,
  StepSnapshot,
  WorkflowSnapshot,
  WorkSnapshot,
} from '../../../domain/workspace/work-snapshot.js';

export type CreateReportSeedInput = {
  prepared: PreparedDocumentGraph;
  missionId: string;
  snapshotId: string;
  capturedAt: string;
  evidenceByStepId?: Record<string, Evidence[]>;
};

export type ReportSeed = {
  snapshot: WorkSnapshot;
  sections: ReportSection[];
  evidence: Evidence[];
};

const evidenceKindByArtifact: Record<AdjustmentArtifact['kind'], EvidenceKind> = {
  image: 'image',
  code: 'code',
  diff: 'diff',
  test_case: 'test_case',
  text: 'text',
};

const artifactRef = (artifact: AdjustmentArtifact): string | undefined => (
  artifact.ref
  ?? ('url' in artifact ? artifact.url : undefined)
  ?? ('patchRef' in artifact ? artifact.patchRef : undefined)
  ?? ('filePath' in artifact ? artifact.filePath : undefined)
);

const artifactPreview = (artifact: AdjustmentArtifact): string | undefined => (
  'content' in artifact ? artifact.content : undefined
);

const evidenceFromRequest = (
  request: AdjustmentRequestAny,
): Evidence[] => request.options.flatMap((option) => (
  (option.artifacts ?? []).map((artifact, index) => ({
    id: artifact.id ?? `${request.id}:${option.id}:artifact:${index + 1}`,
    kind: evidenceKindByArtifact[artifact.kind],
    label: artifact.label ?? option.label,
    goalId: request.goalId,
    workflowId: request.workflowId,
    stepId: request.stepId,
    adjustmentRequestId: request.id,
    ref: artifactRef(artifact),
    preview: artifactPreview(artifact),
    beforeRef: artifact.kind === 'diff' ? artifact.beforeRef : undefined,
    afterRef: artifact.kind === 'diff' ? artifact.afterRef : undefined,
  }))
));

const uniqueEvidence = (items: Evidence[]): Evidence[] => (
  [...new Map(items.map((item) => [item.id, item])).values()]
);

const assertPreparedGraph = (prepared: PreparedDocumentGraph): void => {
  const error = prepared.diagnostics.find((item) => item.level === 'error');
  if (error) {
    throw new Error(`Prepared document graph is invalid: ${error.code} ${error.message}`);
  }
};

const snapshotHierarchy = (vertex: VertexHierarchy): SnapshotHierarchy => ({
  rootId: vertex.rootId,
  parentId: vertex.parentId,
  depth: vertex.depth,
  path: vertex.path,
});

const workflowForGoal = (
  prepared: PreparedDocumentGraph,
  goal: Goal,
): AgentWorkflow | undefined => {
  const workflowId = goal.agentWorkflow?.workflowId;
  return prepared.doc.workflows.find((workflow) => (
    workflowId ? workflow.id === workflowId : workflow.goalId === goal.id
  ));
};

const snapshotStep = (
  workflow: AgentWorkflow,
  step: AgentWorkflow['steps'][number],
  order: number,
  adjustments: AdjustmentRequestAny[],
  evidence: Evidence[],
): StepSnapshot => {
  const stepAdjustments = adjustments.filter((request) => request.stepId === step.id);
  return {
    id: `${workflow.id}:${step.id}`,
    stepId: step.id,
    order,
    status: step.status,
    agentId: step.agent,
    promptTemplateId: step.promptTemplateId,
    promptRunIds: stepAdjustments.flatMap((request) => (
      request.provenance?.promptRunId ? [request.provenance.promptRunId] : []
    )),
    adjustmentRequestIds: stepAdjustments.map((request) => request.id),
    evidenceIds: evidence.filter((item) => item.stepId === step.id).map((item) => item.id),
  };
};

const snapshotWorkflow = (
  workflow: AgentWorkflow,
  adjustments: AdjustmentRequestAny[],
  evidence: Evidence[],
): WorkflowSnapshot => ({
  id: workflow.id,
  workflowId: workflow.id,
  goalId: workflow.goalId,
  status: workflow.status,
  primaryAgent: workflow.primaryAgent,
  steps: workflow.steps.map((step, index) => snapshotStep(workflow, step, index, adjustments, evidence)),
});

export const createReportSeed = ({
  prepared,
  missionId,
  snapshotId,
  capturedAt,
  evidenceByStepId = {},
}: CreateReportSeedInput): ReportSeed => {
  assertPreparedGraph(prepared);
  const mission = prepared.doc.missions.find((item) => item.id === missionId);
  const hierarchy = createDocumentHierarchyReader(prepared.graph);
  const sequence = createDocumentSequenceReader(prepared.graph);
  if (!mission) throw new Error(`Mission not found: ${missionId}`);
  const missionVertex = hierarchy.requireVertex(missionId, 'Mission');

  const evidence = uniqueEvidence([
    ...Object.values(evidenceByStepId).flat(),
    ...prepared.doc.adjustmentRequests.flatMap(evidenceFromRequest),
  ]);
  const goalVertices = hierarchy.getChildrenOfType(missionId, 'Goal');
  if (goalVertices.length !== mission.goals.length) {
    throw new Error(`Mission "${missionId}" hierarchy does not match its Goal declarations`);
  }
  const goals: GoalSnapshot[] = goalVertices
    .map((goalVertex) => {
      const goal = mission.goals.find((item) => item.id === goalVertex.vertexId);
      if (!goal) throw new Error(`Goal not found in Mission "${missionId}": ${goalVertex.vertexId}`);
      const workflow = workflowForGoal(prepared, goal);
      const adjustments = prepared.doc.adjustmentRequests.filter((request) => (
        request.goalId === goal.id && (!workflow || request.workflowId === workflow.id)
      ));
      return {
        goalId: goal.id,
        order: goal.order ?? goal.vertexHierarchy.order ?? 0,
        hierarchy: snapshotHierarchy(goalVertex),
        workflow: workflow ? snapshotWorkflow(workflow, adjustments, evidence) : undefined,
      };
    })
    .sort((left, right) => left.order - right.order);
  const snapshotsByGoalId = Object.fromEntries(goals.map((goal) => [goal.goalId, goal]));
  const sections = mission.goals
    .map<ReportSection>((goal) => {
      const workflow = snapshotsByGoalId[goal.id]?.workflow;
      return {
        id: `section:${goal.id}`,
        goalId: goal.id,
        title: goal.title ?? '',
        summary: goal.dod ?? '',
        order: goal.order ?? goal.vertexHierarchy.order ?? 0,
        workflowId: workflow?.workflowId,
        stepIds: workflow?.steps.map((step) => step.stepId) ?? [],
        adjustmentRequestIds: workflow?.steps.flatMap((step) => step.adjustmentRequestIds) ?? [],
        evidenceIds: workflow?.steps.flatMap((step) => step.evidenceIds) ?? [],
      };
    })
    .sort((left, right) => left.order - right.order);

  return {
    snapshot: {
      id: snapshotId,
      capturedAt,
      missionId,
      missionHierarchy: snapshotHierarchy(missionVertex),
      previousMissionIds: sequence.traceBackward(missionId),
      goals,
    },
    sections,
    evidence,
  };
};
