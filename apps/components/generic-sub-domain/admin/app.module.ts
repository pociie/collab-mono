import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TeamController } from './adapters/inbound/http/team.controller.js';
import { AdminController } from './adapters/inbound/http/admin.controller.js';
import { LocalToolsController } from './adapters/inbound/http/local-tools.controller.js';
import { TeamRuntimeModule } from './composition/runtime/team-runtime.module.js';
import { resolveAdminSecurityRuntimeOptions } from './composition/runtime/admin-security-runtime.options.js';
import { SecurityControlModule } from './composition/security-control/security-control.module.js';

@Module({
  imports: [
    TeamRuntimeModule.forRoot(),
    SecurityControlModule.forRoot(resolveAdminSecurityRuntimeOptions()),
  ],
  controllers: [TeamController, AdminController, LocalToolsController],
})
export class AppModule {}
