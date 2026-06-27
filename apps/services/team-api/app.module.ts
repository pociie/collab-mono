import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TeamController } from './team.controller.js';
import { AdminController } from './admin.controller.js';
import { LocalToolsController } from './local-tools.controller.js';
import { TEAM_API_PROVIDERS } from './providers/team-api.providers.js';

@Module({
  controllers: [TeamController, AdminController, LocalToolsController],
  providers: TEAM_API_PROVIDERS,
})
export class AppModule {}
