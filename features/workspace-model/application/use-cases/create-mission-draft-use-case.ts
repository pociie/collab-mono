import type { CreateMissionDraft } from '../ports/inbound/create-mission-draft.js';
import { createMissionDraft } from '../../domain/mission-policy.js';

export const createMissionDraftUseCase = (): CreateMissionDraft => ({
  execute: createMissionDraft,
});
