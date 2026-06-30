import { z } from 'zod';
import type { Team } from '../../../domain/team/team.js';
import { defineInboundContract } from './inbound-contract.js';

export const FoundTeamInputSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  handle: z.string().min(1),
  founderUserId: z.string().min(1),
  color: z.string().optional(),
  language: z.string().optional(),
}).meta({
  id: 'team.found.v1',
  title: 'Found team input',
});

export type FoundTeamInput = z.output<typeof FoundTeamInputSchema>;

export const FoundTeamContract = defineInboundContract({
  id: 'team.found',
  version: 1,
  input: FoundTeamInputSchema,
});

export interface FoundTeam {
  conduct(input: FoundTeamInput): Team;
}
