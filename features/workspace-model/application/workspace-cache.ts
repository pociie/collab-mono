import type { GoalWorkspace } from '../domain/goal-workspace.js';

export type CachedFeedbackEntry = {
  adjustmentId: string;
  responderId: string;
  response:
    | { kind: 'option_selected'; optionId: string }
    | { kind: 'form_submitted'; answers: Record<string, string> };
  recordedAt: Date;
};

export class GoalWorkspaceCache {
  private readonly workspaces  = new Map<string, GoalWorkspace>();
  private readonly invalidated = new Set<string>();

  invalidate(goalId: string): void {
    this.invalidated.add(goalId);
    this.workspaces.delete(goalId);
  }

  get(goalId: string): GoalWorkspace | undefined {
    if (this.invalidated.has(goalId)) return undefined;
    return this.workspaces.get(goalId);
  }

  set(goalId: string, workspace: GoalWorkspace): void {
    this.workspaces.set(goalId, workspace);
    this.invalidated.delete(goalId);
  }

  private readonly feedbacks = new Map<string, CachedFeedbackEntry[]>();

  record(entry: CachedFeedbackEntry): void {
    const existing = this.feedbacks.get(entry.adjustmentId) ?? [];
    this.feedbacks.set(entry.adjustmentId, [...existing, entry]);
  }

  getFeedback(adjustmentId: string): CachedFeedbackEntry[] {
    return this.feedbacks.get(adjustmentId) ?? [];
  }

  clear(): void {
    this.workspaces.clear();
    this.feedbacks.clear();
    this.invalidated.clear();
  }
}
