import type { Mission } from '../../../domain/mission/mission.js';

export interface SavedMissionReader {
  findById(missionId: string): Mission | undefined;
}
