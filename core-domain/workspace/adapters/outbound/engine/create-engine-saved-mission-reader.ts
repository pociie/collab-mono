import type { PreparedDocumentGraph } from '@collab/engine';
import type { SavedMissionReader } from '../../../application/ports/outbound/saved-mission-reader.js';
import { createMission } from './project-saved-mission.js';

export const createEngineSavedMissionReader = (
  prepared: PreparedDocumentGraph,
): SavedMissionReader => ({
  findById: (missionId) => createMission(prepared, missionId),
});
