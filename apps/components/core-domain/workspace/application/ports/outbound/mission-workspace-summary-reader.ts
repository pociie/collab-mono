export type MissionGoalSummaryView = {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  owner?: string;
  order: number;
  status:
    | 'planned'
    | 'executing'
    | 'decision_pending'
    | 'fulfilled'
    | 'rejected';
  progress: number;
  pendingAdjustmentCount: number;
  outputCount: number;
  source?: 'doc' | 'manual';
  fromDoc?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds?: string[];
  ownerInitials?: string;
  ownerColor?: string;
};

export type MissionWorkspaceSummaryView = {
  missionId: string;
  goals: MissionGoalSummaryView[];
};

export interface MissionWorkspaceSummaryReader {
  read(missionId: string): Promise<MissionWorkspaceSummaryView>;
}
