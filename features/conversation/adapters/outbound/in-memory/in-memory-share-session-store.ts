import type { AdjustmentResponse } from '../../../domain/execution/adjustment-surface.js';
import type { EngineShareSessionRecorder } from '../engine/create-engine-adjustment-resolver.js';

// D4 파이프라인 — 대안 B: engine AST와 분리된 SessionStore
// chat.SubmitAdjustment → 이 store에 기록
// goal.GoalWorkspaceReader → engine AST와 이 store를 merge하여 피드백 반영
export type FeedbackEntry = {
  adjustmentRequestId: string;
  responderId: string;
  response: AdjustmentResponse;
  recordedAt: Date;
};

export class InMemoryShareSessionStore implements EngineShareSessionRecorder {
  private readonly sessions = new Map<string, FeedbackEntry[]>();

  recordFeedback(input: {
    adjustmentRequestId: string;
    responderId: string;
    response: AdjustmentResponse;
  }): void {
    const existing = this.sessions.get(input.adjustmentRequestId) ?? [];
    this.sessions.set(input.adjustmentRequestId, [
      ...existing,
      { ...input, recordedAt: new Date() },
    ]);
  }

  getFeedback(adjustmentRequestId: string): FeedbackEntry[] {
    return this.sessions.get(adjustmentRequestId) ?? [];
  }

  isResolved(adjustmentRequestId: string): boolean {
    return (this.sessions.get(adjustmentRequestId) ?? []).length > 0;
  }

  getAllResolved(): Map<string, FeedbackEntry[]> {
    return new Map(this.sessions);
  }
}
