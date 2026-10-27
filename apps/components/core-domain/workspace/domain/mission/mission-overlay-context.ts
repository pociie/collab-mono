import type { GoalAchievementStatus } from '../workflow/workflow-execution.js';

export interface GoalOverlay {
  assigneeId?: string | null;
  status?: GoalAchievementStatus;
  progress?: number;
}

export interface ExtractedMissionCandidate {
  documentId: string;
  anchorId: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId?: string;
  detail?: ExtractedMissionDetail;
  goals?: readonly ExtractedMissionGoal[];
}

export interface ExtractedMissionDetail {
  purpose?: string;
  deliverable?: string;
  dependencies?: string;
  completionCriteria?: string;
  validation?: string;
  stopConditions?: string;
}

export interface ExtractedMissionGoal {
  title: string;
  detail?: ExtractedMissionDetail;
}

export interface ExtractedMissionProjection {
  id: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId?: string;
  status: 'pending';
  source: 'doc';
  fromDocId: string;
  detail?: ExtractedMissionDetail;
  goals: {
    id: string;
    missionId: string;
    title: string;
    order: number;
    status: 'planned';
    progress: number;
    suggestedAgentKinds: string[];
    source: 'doc';
    fromDocId: string;
    detail?: ExtractedMissionDetail;
  }[];
}

export class MissionOverlayContext {
  private readonly goals = new Map<string, GoalOverlay>();
  private readonly confirmedMissions = new Set<string>();
  private readonly reportIds = new Map<string, string>();
  private readonly activeMissions = new Set<string>();
  private readonly extractedAnchors = new Set<string>();
  private readonly extractedMissions = new Map<string, ExtractedMissionProjection>();
  private extractionVersion = 0;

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

  updateGoal(goalId: string, patch: { status?: GoalAchievementStatus; progress?: number }): void {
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

  extractMissions(candidates: readonly ExtractedMissionCandidate[]): string[] {
    const novel = this.recordExtraction(
      candidates[0]?.documentId ?? '',
      candidates.map(candidate => candidate.anchorId),
    );
    const novelAnchors = new Set(novel);
    for (const candidate of candidates) {
      if (!novelAnchors.has(candidate.anchorId)) continue;
      const key = `${candidate.documentId}:${candidate.anchorId}`;
      const stableId = stableExtractionId(key);
      const missionId = `mission-extracted-${stableId}`;
      const sourceGoals = candidate.goals?.length
        ? candidate.goals
        : [{ title: candidate.title, ...(candidate.detail ? { detail: candidate.detail } : {}) }];
      this.extractedMissions.set(key, {
        id: missionId,
        title: candidate.title,
        teamId: candidate.teamId,
        projectId: candidate.projectId,
        ...(candidate.workAreaId ? { workAreaId: candidate.workAreaId } : {}),
        status: 'pending',
        source: 'doc',
        fromDocId: candidate.documentId,
        ...(candidate.detail ? { detail: candidate.detail } : {}),
        goals: sourceGoals.map((goal, index) => {
          const goalStableId = stableExtractionId(`${key}:goal:${index}:${goal.title}`);
          return {
            id: `goal-extracted-${goalStableId}`,
            missionId,
            title: goal.title,
            order: index,
            status: 'planned',
            progress: 0,
            suggestedAgentKinds: ['spec'],
            source: 'doc',
            fromDocId: candidate.documentId,
            ...(goal.detail ? { detail: goal.detail } : {}),
          };
        }),
      });
    }
    if (novel.length > 0) this.extractionVersion += 1;
    return novel;
  }

  getExtractedMissions(): ExtractedMissionProjection[] {
    return [...this.extractedMissions.values()];
  }

  getExtractionVersion(): number {
    return this.extractionVersion;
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
          overlay.assigneeId === null ? undefined : (overlay.assigneeId ?? goal.assigneeId),
        ...(overlay.status !== undefined && { status: overlay.status }),
        ...(overlay.progress !== undefined && { progress: overlay.progress }),
      };
    });
  }
}

function stableExtractionId(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
