import type { WorkspaceContextDto } from '../../../read-model.js';

export interface ReadTeamWorkspaceContextInput {
  readonly teamId: string;
  readonly userId: string;
}

export interface ReadTeamWorkspaceContext {
  conduct(input: ReadTeamWorkspaceContextInput): Promise<WorkspaceContextDto>;
}
