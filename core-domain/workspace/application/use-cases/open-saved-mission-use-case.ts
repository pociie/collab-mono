import type { OpenSavedMission } from '../ports/inbound/open-saved-mission.js';
import type { SavedMissionReader } from '../ports/outbound/saved-mission-reader.js';

export const createOpenSavedMissionUseCase = (
  savedMissionReader: SavedMissionReader,
): OpenSavedMission => ({
  execute: (missionId) => savedMissionReader.findById(missionId),
});
