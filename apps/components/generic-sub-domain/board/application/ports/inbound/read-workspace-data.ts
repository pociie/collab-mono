import type { WorkspaceDataDto } from '../../../read-model.js';

export interface ReadWorkspaceDataInput {
  readonly teamId: string;
  readonly projectId?: string;
  readonly allowedProjectIds?: readonly string[];
}

export interface ReadWorkspaceData {
  conduct(input: ReadWorkspaceDataInput): Promise<WorkspaceDataDto>;
}
