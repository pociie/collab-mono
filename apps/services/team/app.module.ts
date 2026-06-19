import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TeamController } from './team.controller.js';
import { AdminController } from './admin.controller.js';
import { LocalToolsController } from './local-tools.controller.js';
import { TeamReadRepository } from './store/team-read.repository.js';
import { StorageConfigService } from './store/storage-config.service.js';
import { PersonalSettingsService } from './store/personal-settings.service.js';
import { PluginSettingsService } from './store/plugin-settings.service.js';

@Module({
  controllers: [TeamController, AdminController, LocalToolsController],
  providers: [StorageConfigService, TeamReadRepository, PersonalSettingsService, PluginSettingsService],
})
export class AppModule {}
