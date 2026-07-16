import {
  documentGraphRuntimeCommandHandlers,
  documentGraphRuntimeQueryHandlers,
} from './document-graph-runtime/index.js';
import { goalWorkspaceQueryHandlers } from './goal-workspace/index.js';
import { missionWorkflowCommandHandlers } from './mission-workflow/index.js';
import {
  workspaceDocumentCommandHandlers,
  workspaceDocumentQueryHandlers,
} from './workspace-document/index.js';
import {
  workspaceStorageCommandHandlers,
  workspaceStorageQueryHandlers,
} from './workspace-storage/index.js';

export * from './document-graph-runtime/index.js';
export * from './goal-workspace/index.js';
export * from './mission-workflow/index.js';
export * from './workspace-document/index.js';
export * from './workspace-storage/index.js';

export const workspaceCommandHandlers = [
  ...workspaceStorageCommandHandlers,
  ...workspaceDocumentCommandHandlers,
  ...missionWorkflowCommandHandlers,
  ...documentGraphRuntimeCommandHandlers,
];

export const workspaceQueryHandlers = [
  ...workspaceStorageQueryHandlers,
  ...workspaceDocumentQueryHandlers,
  ...goalWorkspaceQueryHandlers,
  ...documentGraphRuntimeQueryHandlers,
];
