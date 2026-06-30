import type { GoalAchievementStatus } from '../workflow/workflow-execution.js';

export interface GoalOverlay {
  assigneeId?: string | null;
  status?: GoalAchievementStatus;
  progress?: number;
}

export class MissionOverlayContext {
  private readonly goals = new Map<string, GoalOverlay>();
  private readonly confirmedMissions = new Set<string>();
  private readonly reportIds = new Map<string, string>();
  private readonly activeMissions = new Set<string>();
  private readonly extractedAnchors = new Set<string>();

  confirmDeploy(missionId: string, reportId?: string): void {
    this.confirmedMissions.add(missionId);
    if (reportId) this.reportIds.set(missionId, reportId);
  }

  isConfirmedDeployed(missionId: string): boolean {
    return this.confirmedMissions.has(missionId);
  }

  getReportId(missionId: string): string | undefined {
    return this.reportIds.get(missionId);
  }

  setActive(missionId: string): void {
    this.activeMissions.add(missionId);
  }

  isActive(missionId: string): boolean {
    return this.activeMissions.has(missionId);
  }

  assign(goalId: string, assigneeId: string): void {
    this.goals.set(goalId, { ...this.goals.get(goalId), assigneeId });
  }

  unassign(goalId: string): void {
    this.goals.set(goalId, { ...this.goals.get(goalId), assigneeId: null });
  }

  updateGoal(
    goalId: string,
    patch: { status?: GoalAchievementStatus; progress?: number },
  ): void {
    const current = this.goals.get(goalId) ?? {};
    this.goals.set(goalId, { ...current, ...patch });
  }

  hasOverlay(goalId: string): boolean {
    return this.goals.has(goalId);
  }

  recordExtraction(documentId: string, sourceAnchorIds: string[]): string[] {
    const novel: string[] = [];
    for (const anchorId of sourceAnchorIds) {
      const key = `${documentId}:${anchorId}`;
      if (!this.extractedAnchors.has(key)) {
        this.extractedAnchors.add(key);
        novel.push(anchorId);
      }
    }
    return novel;
  }

  isExtracted(documentId: string, anchorId: string): boolean {
    return this.extractedAnchors.has(`${documentId}:${anchorId}`);
  }

  applyToGoals<
    TGoal extends {
      id: string;
      assigneeId?: string;
      status: GoalAchievementStatus;
      progress: number;
    },
  >(goals: TGoal[]): TGoal[] {
    if (this.goals.size === 0) return goals;
    return goals.map(goal => {
      const overlay = this.goals.get(goal.id);
      if (!overlay) return goal;
      return {
        ...goal,
        assigneeId:
          overlay.assigneeId === null
            ? undefined
            : overlay.assigneeId ?? goal.assigneeId,
        ...(overlay.status !== undefined && { status: overlay.status }),
        ...(overlay.progress !== undefined && { progress: overlay.progress }),
      };
    });
  }
}
