import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { TEAM_STORAGE_PROVIDERS } from './team-storage.providers.js';

@Module({
  providers: TEAM_STORAGE_PROVIDERS,
  exports: TEAM_STORAGE_PROVIDERS,
})
export class TeamStorageModule {}
