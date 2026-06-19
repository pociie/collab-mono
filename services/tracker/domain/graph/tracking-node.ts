export type SnapshotHierarchy = {
  rootId: string;
  parentId: string | null;
  depth: number;
  path: string[];
};

export type TrackingNode =
  | { kind: 'mission'; id: string; missionId: string; hierarchy?: SnapshotHierarchy }
  | { kind: 'goal'; id: string; goalId: string; hierarchy: SnapshotHierarchy }
  | { kind: 'workflow_snapshot'; id: string; snapshotId: string; workflowId: string }
  | { kind: 'step_snapshot'; id: string; snapshotId: string; stepId: string }
  | { kind: 'prompt_run'; id: string; promptRunId: string }
  | { kind: 'adjustment'; id: string; adjustmentRequestId: string }
  | { kind: 'feedback'; id: string; feedbackId: string }
  | { kind: 'decision'; id: string; decisionId: string }
  | { kind: 'evidence'; id: string; evidenceId: string }
  | { kind: 'publication'; id: string; publicationId: string };
