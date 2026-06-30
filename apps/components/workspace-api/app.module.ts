import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { WorkspaceController } from './adapters/inbound/http/workspace.controller.js';
import { AdminController } from './adapters/inbound/http/admin.controller.js';
import { WorkspaceRuntimeModule } from './composition/runtime/workspace-runtime.module.js';

@Module({
  imports: [WorkspaceRuntimeModule.forRoot()],
  controllers: [WorkspaceController, AdminController],
})
export class AppModule {}
