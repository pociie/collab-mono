import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TeamController } from './adapters/inbound/http/team.controller.js';
import { AdminController } from './adapters/inbound/http/admin.controller.js';
import { LocalToolsController } from './adapters/inbound/http/local-tools.controller.js';
import { ToolLaunchController } from './adapters/inbound/http/tool-launch.controller.js';
import { TeamRuntimeModule } from './composition/runtime/team-runtime.module.js';
import { resolveAdminSecurityRuntimeOptions } from './composition/runtime/admin-security-runtime.options.js';
import { SecurityControlModule } from './composition/security-control/security-control.module.js';
import { ToolLaunchModule } from './composition/tool-launch/tool-launch.module.js';
import { isDevelopmentWebhookEnabled } from '@collab/app-infra/development-webhook';
import { DevelopmentServiceWebhookController } from './adapters/inbound/http/development-service-webhook.controller.js';

const DEVELOPMENT_WEBHOOK_CONTROLLERS = isDevelopmentWebhookEnabled()
  ? [DevelopmentServiceWebhookController]
  : [];

@Module({
  imports: [
    TeamRuntimeModule.forRoot(),
    SecurityControlModule.forRoot(resolveAdminSecurityRuntimeOptions()),
    ToolLaunchModule,
  ],
  controllers: [
    TeamController,
    AdminController,
    LocalToolsController,
    ToolLaunchController,
    ...DEVELOPMENT_WEBHOOK_CONTROLLERS,
  ],
})
export class AppModule {}
