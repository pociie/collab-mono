import 'reflect-metadata';
import { type DynamicModule, Module } from '@nestjs/common';
import {
  resolveWorkspaceRuntimeOptions,
  type WorkspaceRuntimeModuleOptions,
} from './workspace-runtime.options.js';
import { WorkspaceRuntimeBootstrapper } from './workspace-runtime.bootstrapper.js';
import { WorkspaceCqrsModule } from '../cqrs/workspace-cqrs.module.js';
import { WorkspaceReadModelModule } from '../workspace-read-model/workspace-read-model.module.js';
import { WorkspaceRuntimeOptionsModule } from './workspace-runtime-options.module.js';
import { WorkspaceStorageModule } from '../workspace-storage/workspace-storage.module.js';
import { DaprSubscriptionController } from '../../adapters/inbound/dapr/subscription.controller.js';
import { WorkspaceSubscriptionDispatcher } from '../subscription/workspace-subscription-dispatcher.js';
import { WORKSPACE_SUBSCRIPTION_DISPATCH_PORT } from './workspace-runtime.tokens.js';

@Module({})
export class WorkspaceRuntimeModule {
  static forRoot(options: WorkspaceRuntimeModuleOptions = {}): DynamicModule {
    const runtimeOptions = resolveWorkspaceRuntimeOptions(options);
    return {
      module: WorkspaceRuntimeModule,
      imports: [
        WorkspaceRuntimeOptionsModule.register(runtimeOptions),
        WorkspaceStorageModule,
        WorkspaceReadModelModule,
        WorkspaceCqrsModule,
      ],
      controllers: [DaprSubscriptionController],
      providers: [
        WorkspaceRuntimeBootstrapper,
        WorkspaceSubscriptionDispatcher,
        {
          provide: WORKSPACE_SUBSCRIPTION_DISPATCH_PORT,
          useExisting: WorkspaceSubscriptionDispatcher,
        },
      ],
      exports: [
        WorkspaceStorageModule,
        WorkspaceReadModelModule,
        WorkspaceCqrsModule,
        WORKSPACE_SUBSCRIPTION_DISPATCH_PORT,
      ],
    };
  }
}
