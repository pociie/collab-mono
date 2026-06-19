import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { GoalWorkspaceCache, InMemoryWorkflowEventJournal } from '@collab/feature-workspace/engine';
import { WorkspaceController } from './workspace.controller.js';
import { DaprSubscriptionController } from './dapr-subscription.controller.js';
import { AdminController } from './admin.controller.js';
import { PreparedGraphService } from './prepared-graph.service.js';
import { WorkspaceReadRepository } from './store/workspace-read.repository.js';
import { WorkspaceStorageConfigService } from './store/workspace-storage-config.service.js';
import { MissionOverlayService } from './store/mission-overlay.service.js';

const cache   = new GoalWorkspaceCache();
const journal = new InMemoryWorkflowEventJournal();

@Module({
  controllers: [WorkspaceController, DaprSubscriptionController, AdminController],
  providers: [
    PreparedGraphService,
    WorkspaceStorageConfigService,
    WorkspaceReadRepository,
    MissionOverlayService,
    { provide: 'WORKSPACE_CACHE',   useValue: cache   },
    { provide: 'WORKSPACE_JOURNAL', useValue: journal },
  ],
})
export class AppModule {}
