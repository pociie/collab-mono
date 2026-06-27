import { Injectable } from '@nestjs/common';
import type { GoalStatusDto } from '@collab/workspace-contracts';

export interface GoalOverlay {
  /** null = explicitly unassigned; string = assigned to user; undefined = no override */
  assigneeId?: string | null;
  status?: GoalStatusDto;
  progress?: number;
}

@Injectable()
export class MissionOverlayService {
  private readonly goals = new Map<string, GoalOverlay>();
  private readonly confirmedMissions = new Set<string>();
  private readonly reportIds = new Map<string, string>();
  private readonly activeMissions = new Set<string>();
  /** Tracks already-extracted anchor keys: `${documentId}:${anchorId}` */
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

  updateGoal(goalId: string, patch: { status?: GoalStatusDto; progress?: number }): void {
    const current = this.goals.get(goalId) ?? {};
    this.goals.set(goalId, { ...current, ...patch });
  }

  hasOverlay(goalId: string): boolean {
    return this.goals.has(goalId);
  }

  /**
   * Records extraction for a set of anchors. Returns only the anchor IDs that
   * had not been extracted before (idempotency: duplicate anchorId+documentId
   * pairs are silently skipped).
   */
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

  applyToGoals<G extends { id: string; assigneeId?: string; status: GoalStatusDto; progress: number }>(
    goals: G[],
  ): G[] {
    if (this.goals.size === 0) return goals;
    return goals.map(g => {
      const ov = this.goals.get(g.id);
      if (!ov) return g;
      return {
        ...g,
        assigneeId: ov.assigneeId === null ? undefined : (ov.assigneeId ?? g.assigneeId),
        ...(ov.status !== undefined && { status: ov.status }),
        ...(ov.progress !== undefined && { progress: ov.progress }),
      };
    });
  }
}
