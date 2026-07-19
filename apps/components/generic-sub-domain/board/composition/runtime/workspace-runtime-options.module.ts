import 'reflect-metadata';
import { type DynamicModule, Global, Module } from '@nestjs/common';
import {
  WORKSPACE_RUNTIME_OPTIONS,
  type ResolvedWorkspaceRuntimeModuleOptions,
} from './workspace-runtime.options.js';

@Global()
@Module({})
export class WorkspaceRuntimeOptionsModule {
  static register(options: ResolvedWorkspaceRuntimeModuleOptions): DynamicModule {
    return {
      module: WorkspaceRuntimeOptionsModule,
      providers: [
        {
          provide: WORKSPACE_RUNTIME_OPTIONS,
          useValue: options,
        },
      ],
      exports: [WORKSPACE_RUNTIME_OPTIONS],
    };
  }
}
