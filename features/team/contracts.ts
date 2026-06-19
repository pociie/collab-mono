import { z } from 'zod';
import {
  FoundTeamContract,
  FoundTeamInputSchema,
} from './application/ports/inbound/found-team.js';
import {
  TeamCommand,
  TeamCommandContract,
} from './application/ports/inbound/team-command.js';

export {
  FoundTeamContract,
  FoundTeamInputSchema,
  TeamCommand,
  TeamCommandContract,
};
export type {
  FoundTeamInput,
} from './application/ports/inbound/found-team.js';
export type {
  TeamCommand as TeamCommandInput,
} from './application/ports/inbound/team-command.js';

export const TEAM_INBOUND_CONTRACTS = [
  FoundTeamContract,
  TeamCommandContract,
] as const;

export function createTeamInboundJsonSchemas() {
  return {
    [FoundTeamContract.id]: z.toJSONSchema(FoundTeamInputSchema, {
      io: 'input',
      target: 'openapi-3.0',
    }),
    [TeamCommandContract.id]: z.toJSONSchema(TeamCommand, {
      io: 'input',
      target: 'openapi-3.0',
    }),
  };
}
