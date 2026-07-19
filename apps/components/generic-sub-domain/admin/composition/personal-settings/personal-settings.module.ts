import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TEAM_SETTINGS_PROVIDERS } from './personal-settings.providers.js';
import { TeamStorageModule } from '../team-storage/team-storage.module.js';

@Module({
  imports: [TeamStorageModule],
  providers: TEAM_SETTINGS_PROVIDERS,
  exports: TEAM_SETTINGS_PROVIDERS,
})
export class PersonalSettingsModule {}

export { PersonalSettingsModule as TeamSettingsModule };
