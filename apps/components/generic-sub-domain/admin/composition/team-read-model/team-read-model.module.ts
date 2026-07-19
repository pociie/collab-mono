import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TEAM_QUERY_PROVIDERS } from './team-read-model.providers.js';
import { PersonalSettingsModule } from '../personal-settings/personal-settings.module.js';
import { TeamStorageModule } from '../team-storage/team-storage.module.js';

@Module({
  imports: [TeamStorageModule, PersonalSettingsModule],
  providers: TEAM_QUERY_PROVIDERS,
  exports: TEAM_QUERY_PROVIDERS,
})
export class TeamReadModelModule {}

export { TeamReadModelModule as TeamQueryModule };
