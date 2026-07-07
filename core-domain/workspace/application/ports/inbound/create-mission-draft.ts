import { z } from 'zod';
import type { Mission } from '../../../domain/mission/mission.js';
import { defineInboundContract } from './inbound-contract.js';

export const CreateMissionDraftInputSchema = z.strictObject({
  documentId: z.string().min(1),
  documentTitle: z.string().optional(),
  icon: z.string().optional(),
  anchorId: z.string().optional(),
  headingPath: z.array(z.string()),
  excerpt: z.string().optional(),
  title: z.string().optional(),
  category: z.string().optional(),
  team: z.string().optional(),
}).meta({
  id: 'workspace.mission-draft.create.v1',
  title: 'Create mission draft input',
});

export type CreateMissionDraftInput =
  z.output<typeof CreateMissionDraftInputSchema>;

export const CreateMissionDraftContract = defineInboundContract({
  id: 'workspace.mission-draft.create',
  version: 1,
  input: CreateMissionDraftInputSchema,
});

export interface CreateMissionDraft {
  execute(seed: CreateMissionDraftInput): Mission;
}
