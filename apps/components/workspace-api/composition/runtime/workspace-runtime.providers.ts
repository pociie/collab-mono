import {
  createGoalWorkspaceCache,
  createInMemoryWorkflowEventJournal,
} from '@collab/feature-workspace-model/composition';
import {
  createWorkspaceMissionOverlay,
  createWorkspacePreparedGraphStore,
} from '@collab/feature-workspace-model/composition';
import {
  WORKSPACE_CACHE,
  WORKSPACE_JOURNAL,
  WORKSPACE_MISSION_OVERLAY,
  WORKSPACE_PREPARED_GRAPH,
} from './workspace-runtime.tokens.js';

export const WORKSPACE_RUNTIME_PROVIDERS = [
  { provide: WORKSPACE_PREPARED_GRAPH, useFactory: createWorkspacePreparedGraphStore },
  { provide: WORKSPACE_MISSION_OVERLAY, useFactory: createWorkspaceMissionOverlay },
  { provide: WORKSPACE_CACHE, useFactory: createGoalWorkspaceCache },
  { provide: WORKSPACE_JOURNAL, useValue: createInMemoryWorkflowEventJournal() },
];
