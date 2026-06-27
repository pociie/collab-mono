import type { ReportRecord } from '@collab/service-reporting';
import type { TrackingSeed } from '../../../domain/graph/tracking-seed.js';

export const mapReportRecordToTrackingSeed = (
  record: ReportRecord,
): TrackingSeed => ({
  reportId: record.report.id,
  sourceRevision: record.revision,
  missionId: record.report.missionId,
  snapshots: record.report.snapshots.map((snapshot) => ({
    id: snapshot.id,
    missionHierarchy: { ...snapshot.missionHierarchy, path: [...snapshot.missionHierarchy.path] },
    previousMissionIds: [...snapshot.previousMissionIds],
    goals: snapshot.goals.map((goal) => ({
      goalId: goal.goalId,
      hierarchy: { ...goal.hierarchy, path: [...goal.hierarchy.path] },
      workflow: goal.workflow
        ? {
            workflowId: goal.workflow.workflowId,
            steps: goal.workflow.steps.map((step) => ({
              stepId: step.stepId,
              promptRunIds: [...step.promptRunIds],
              adjustmentRequestIds: [...step.adjustmentRequestIds],
              evidenceIds: [...step.evidenceIds],
            })),
          }
        : undefined,
    })),
  })),
  reviewSessions: record.report.reviewSessions.map((session) => ({
    feedback: session.feedback.map((feedback) => ({
      id: feedback.id,
      adjustmentRequestId: feedback.adjustmentRequestId,
    })),
    decisions: session.decisions.map((decision) => ({
      id: decision.id,
      adjustmentRequestId: decision.adjustmentRequestId,
    })),
  })),
  evidence: record.report.evidence.map((evidence) => ({
    id: evidence.id,
    stepId: evidence.stepId,
    adjustmentRequestId: evidence.adjustmentRequestId,
  })),
  publications: record.report.publications.map((publication) => ({
    id: publication.id,
    evidenceIds: [...publication.evidenceIds],
  })),
});
