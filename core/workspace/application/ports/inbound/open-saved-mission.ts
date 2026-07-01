import type { Mission } from '../../../domain/mission/mission.js';

export interface OpenSavedMission {
  execute(missionId: string): Mission | undefined;
}
