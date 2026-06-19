import { z } from 'zod';
import {
  CreateMissionDraftContract,
  CreateMissionDraftInputSchema,
} from './application/ports/inbound/create-mission-draft.js';
import {
  GoalWorkspaceCommand,
  GoalWorkspaceCommandContract,
} from './application/ports/inbound/goal-workspace-command.js';
import {
  MissionCommand,
  MissionCommandContract,
  MissionDocumentCommand,
  MissionDocumentCommandContract,
  MissionGoalPatchSchema,
  MissionPatchSchema,
} from './application/ports/inbound/mission-command.js';

export {
  CreateMissionDraftContract,
  CreateMissionDraftInputSchema,
  GoalWorkspaceCommand,
  GoalWorkspaceCommandContract,
  MissionCommand,
  MissionCommandContract,
  MissionDocumentCommand,
  MissionDocumentCommandContract,
  MissionGoalPatchSchema,
  MissionPatchSchema,
};
export type {
  CreateMissionDraftInput,
} from './application/ports/inbound/create-mission-draft.js';
export type {
  GoalWorkspaceCommand as GoalWorkspaceCommandInput,
} from './application/ports/inbound/goal-workspace-command.js';
export type {
  MissionCommand as MissionCommandInput,
  MissionDocumentCommand as MissionDocumentCommandInput,
  MissionGoalPatch,
  MissionPatch,
} from './application/ports/inbound/mission-command.js';

export const WORKSPACE_INBOUND_CONTRACTS = [
  CreateMissionDraftContract,
  MissionDocumentCommandContract,
  MissionCommandContract,
  GoalWorkspaceCommandContract,
] as const;

export function createWorkspaceInboundJsonSchemas() {
  return {
    [CreateMissionDraftContract.id]: z.toJSONSchema(
      CreateMissionDraftInputSchema,
      { io: 'input', target: 'openapi-3.0' },
    ),
    [MissionDocumentCommandContract.id]: z.toJSONSchema(
      MissionDocumentCommand,
      { io: 'input', target: 'openapi-3.0' },
    ),
    [MissionCommandContract.id]: z.toJSONSchema(MissionCommand, {
      io: 'input',
      target: 'openapi-3.0',
    }),
    [GoalWorkspaceCommandContract.id]: z.toJSONSchema(
      GoalWorkspaceCommand,
      { io: 'input', target: 'openapi-3.0' },
    ),
  };
}
