import type { WorkSnapshot } from './work-snapshot.js';

export type WorkflowSnapshotCaptured = {
  type: 'workspace.workflow_snapshot_captured';
  snapshot: WorkSnapshot;
};

export type WorkspaceResultSubmitted = {
  type: 'workspace.result_submitted';
};

export type WorkspaceEvent =
  | WorkflowSnapshotCaptured
  | WorkspaceResultSubmitted;
