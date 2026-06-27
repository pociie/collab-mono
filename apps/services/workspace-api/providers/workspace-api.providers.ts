import { GoalWorkspaceCache, InMemoryWorkflowEventJournal } from '@collab/feature-workspace-model/engine';
import { MissionOverlayService } from '../store/mission-overlay.service.js';
import { PreparedGraphService } from '../prepared-graph.service.js';
import { WorkspaceReadRepository } from '../store/workspace-read.repository.js';
import { WorkspaceStorageConfigService } from '../store/workspace-storage-config.service.js';
import { WORKSPACE_CACHE, WORKSPACE_JOURNAL } from './workspace.tokens.js';

export const workspaceApiProviders = [
  PreparedGraphService,
  WorkspaceStorageConfigService,
  WorkspaceReadRepository,
  MissionOverlayService,
  { provide: WORKSPACE_CACHE, useValue: new GoalWorkspaceCache() },
  { provide: WORKSPACE_JOURNAL, useValue: new InMemoryWorkflowEventJournal() },
];
