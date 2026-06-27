import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { WorkspaceController } from './workspace.controller.js';
import { DaprSubscriptionController } from './dapr-subscription.controller.js';
import { AdminController } from './admin.controller.js';
import {
  workspaceCommandHandlers,
  workspaceQueryHandlers,
} from './cqrs/index.js';
import { workspaceApiProviders } from './providers/workspace-api.providers.js';

@Module({
  imports: [CqrsModule],
  controllers: [WorkspaceController, DaprSubscriptionController, AdminController],
  providers: [
    ...workspaceApiProviders,
    ...workspaceCommandHandlers,
    ...workspaceQueryHandlers,
  ],
})
export class AppModule {}
