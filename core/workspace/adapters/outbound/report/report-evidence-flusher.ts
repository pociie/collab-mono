import type { WorkflowEventJournal } from '../../../application/ports/outbound/workflow-event-journal.js';
import type { GoalFulfilled } from '../../../domain/goal-workspace/goal-fulfilled.js';

// Report 사이드카 서비스와 통신하는 최소 인터페이스.
// 실제 gRPC / REST 클라이언트는 이 포트를 구현하는 별도 어댑터로 교체한다.
export type ReportService = {
  attachEvidence(input: {
    goalId: string;
    missionId: string;
    events: Array<{ adjustmentId: string; responderId: string; settledAt: Date }>;
  }): void;
  captureWorkflowSnapshot(input: { goalId: string; fulfilledAt: Date }): void;
};

// goalFulfilled 이벤트를 수신하면 저널을 플러시하여 Report 서비스로 전송한다.
// WorkflowEventJournal (이벤트 소싱) → Report.attachEvidence (영속성 저장소)
export const createReportEvidenceFlusher = (
  journal: WorkflowEventJournal,
  report: ReportService,
) => ({
  onGoalFulfilled({ goalId, missionId, workflowId, fulfilledAt }: GoalFulfilled): void {
    // workflowId 가 있으면 해당 워크플로 이벤트만 플러시, 없으면 전체 플러시
    const events = journal.flush(workflowId);

    report.attachEvidence({
      goalId,
      missionId,
      events: events.map(e => ({
        adjustmentId: e.adjustmentId,
        responderId: e.responderId,
        settledAt: e.settledAt,
      })),
    });

    report.captureWorkflowSnapshot({ goalId, fulfilledAt });
  },
});
