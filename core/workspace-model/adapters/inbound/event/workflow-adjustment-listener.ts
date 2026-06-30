// ACL 어댑터: chat 모듈의 WorkflowAdjustmentSettled 이벤트를 수신하여
// goal domain service(GoalWorkspaceCache)와 workflow event journal에 전달한다.
//
// 순환 의존성 방지: chat ↔ goal 순환을 끊기 위해 chat 타입을 직접 import하지 않고
// goal이 필요한 필드만 담은 로컬 인터페이스를 정의한다.
import type { WorkflowEventJournal } from '../../../application/ports/outbound/workflow-event-journal.js';
import type { GoalWorkspaceCache } from '../../../domain/goal-workspace/goal-workspace-feedback-cache.js';

// chat.WorkflowAdjustmentSettled 의 구조적 서브타입 — goal이 필요한 필드만 선언
export type AdjustmentSettledEvent = {
  kind: 'WorkflowAdjustmentSettled';
  adjustmentId: string;
  executionId: string;
  stepId?: string;
  goalId?: string;
  workflowId?: string;
  responderId: string;
  response:
    | { kind: 'option_selected'; optionId: string }
    | { kind: 'form_submitted'; answers: Record<string, string> };
  settledAt: Date;
};

export type WorkflowAdjustmentEventHandler = (event: AdjustmentSettledEvent) => void;

export const createWorkflowAdjustmentListener = (
  cache: GoalWorkspaceCache,
  journal?: WorkflowEventJournal,
): WorkflowAdjustmentEventHandler => (event) => {
  if (event.goalId) {
    cache.invalidate(event.goalId);
  }

  const response = event.response.kind === 'option_selected'
    ? { kind: 'option_selected' as const, optionId: event.response.optionId }
    : { kind: 'form_submitted' as const, answers: event.response.answers };

  cache.record({
    adjustmentId: event.adjustmentId,
    responderId: event.responderId,
    response,
    recordedAt: event.settledAt,
  });

  journal?.append({
    adjustmentId: event.adjustmentId,
    executionId: event.executionId,
    stepId: event.stepId,
    workflowId: event.workflowId,
    goalId: event.goalId,
    responderId: event.responderId,
    settledAt: event.settledAt,
  });
};
