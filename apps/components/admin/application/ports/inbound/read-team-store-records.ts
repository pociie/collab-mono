import type { TeamStoreRecord } from '@collab/feature-team-collaboration/read-model';

export interface ListTeamStoreRecords {
  conduct(): Promise<TeamStoreRecord[]>;
}
