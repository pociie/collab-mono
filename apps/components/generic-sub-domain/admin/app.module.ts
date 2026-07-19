import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TeamController } from './adapters/inbound/http/team.controller.js';
import { AdminController } from './adapters/inbound/http/admin.controller.js';
import { AuthController } from './adapters/inbound/http/auth.controller.js';
import { LocalToolsController } from './adapters/inbound/http/local-tools.controller.js';
import { TeamRuntimeModule } from './composition/runtime/team-runtime.module.js';

@Module({
  imports: [TeamRuntimeModule.forRoot()],
  controllers: [TeamController, AdminController, AuthController, LocalToolsController],
})
export class AppModule {}
