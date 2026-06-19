export type StepSnapshot = {
  id: string;
  stepId: string;
  order: number;
  status: string;
  agentId: string;
  promptTemplateId?: string;
  promptRunIds: string[];
  adjustmentRequestIds: string[];
  evidenceIds: string[];
};

export type WorkflowSnapshot = {
  id: string;
  workflowId: string;
  goalId: string;
  status: string;
  primaryAgent: string;
  steps: StepSnapshot[];
};

export type SnapshotHierarchy = {
  rootId: string;
  parentId: string | null;
  depth: number;
  path: string[];
};

export type GoalSnapshot = {
  goalId: string;
  order: number;
  hierarchy: SnapshotHierarchy;
  workflow?: WorkflowSnapshot;
};

export type WorkSnapshot = {
  id: string;
  capturedAt: string;
  missionId: string;
  missionHierarchy: SnapshotHierarchy;
  previousMissionIds: string[];
  goals: GoalSnapshot[];
};
