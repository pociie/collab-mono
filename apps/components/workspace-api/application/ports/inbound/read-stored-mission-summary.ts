import type { MissionWorkspaceSummaryDto } from '../../../read-model.js';

export interface ReadStoredMissionSummaryInput {
  readonly missionId: string;
}

export interface ReadStoredMissionSummary {
  conduct(input: ReadStoredMissionSummaryInput): Promise<MissionWorkspaceSummaryDto | undefined>;
}
