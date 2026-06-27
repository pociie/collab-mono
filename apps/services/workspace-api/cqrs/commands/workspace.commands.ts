import type { PreparedDocumentGraph } from '@collab/engine';
import type {
  CreateWorkspaceDocumentInput,
  GoalStatusDto,
} from '@collab/workspace-contracts';
import type { WorkspaceStorageAdapter, WriteMissionDeployRecordInput } from '@collab/feature-workspace-model/server';

export class CreateWorkspaceDocumentCommand {
  constructor(readonly input: CreateWorkspaceDocumentInput) {}
}

export class SetWorkspaceStorageCommand {
  constructor(readonly adapter: WorkspaceStorageAdapter) {}
}

export class ConfigureWorkspaceStorageCommand {
  constructor(readonly input: {
    notionToken?: string;
    notionDocumentsDbId?: string;
    obsidianApiUrl?: string;
    obsidianApiKey?: string;
  }) {}
}

export class TestWorkspaceStorageCommand {
  constructor(readonly input: {
    adapter: WorkspaceStorageAdapter;
    notionToken?: string;
    notionDocumentsDbId?: string;
    obsidianApiUrl?: string;
    obsidianApiKey?: string;
    areaIds?: string[];
  }) {}
}

export class ReloadWorkspaceStorageCommand {}

export class SetPreparedGraphCommand {
  constructor(readonly graph: PreparedDocumentGraph) {}
}

export class ClearPreparedGraphCommand {}

export class AssignMissionCommand {
  constructor(readonly input: { goalId: string; assigneeId: string }) {}
}

export class UnassignMissionCommand {
  constructor(readonly input: { goalId: string }) {}
}

export class UpdateMissionGoalCommand {
  constructor(readonly input: { goalId: string; status?: GoalStatusDto; progress?: number }) {}
}

export class ExtractMissionsCommand {
  constructor(readonly input: { documentId: string; sourceAnchorIds: string[] }) {}
}

export class SetMissionActiveCommand {
  constructor(readonly input: { missionId: string; documentId?: string }) {}
}

export class ConfirmMissionDeployCommand {
  constructor(readonly input: WriteMissionDeployRecordInput) {}
}
