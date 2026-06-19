import type { SnapshotHierarchy } from './tracking-node.js';

export type TrackingStepSeed = {
  stepId: string;
  promptRunIds: string[];
  adjustmentRequestIds: string[];
  evidenceIds: string[];
};

export type TrackingWorkflowSeed = {
  workflowId: string;
  steps: TrackingStepSeed[];
};

export type TrackingGoalSeed = {
  goalId: string;
  hierarchy: SnapshotHierarchy;
  workflow?: TrackingWorkflowSeed;
};

export type TrackingSnapshotSeed = {
  id: string;
  missionHierarchy: SnapshotHierarchy;
  previousMissionIds: string[];
  goals: TrackingGoalSeed[];
};

export type TrackingReviewSeed = {
  feedback: {
    id: string;
    adjustmentRequestId?: string;
  }[];
  decisions: {
    id: string;
    adjustmentRequestId?: string;
  }[];
};

export type TrackingEvidenceSeed = {
  id: string;
  stepId?: string;
  adjustmentRequestId?: string;
};

export type TrackingPublicationSeed = {
  id: string;
  evidenceIds: string[];
};

export type TrackingSeed = {
  reportId: string;
  sourceRevision: number;
  missionId: string;
  snapshots: TrackingSnapshotSeed[];
  reviewSessions: TrackingReviewSeed[];
  evidence: TrackingEvidenceSeed[];
  publications: TrackingPublicationSeed[];
};
