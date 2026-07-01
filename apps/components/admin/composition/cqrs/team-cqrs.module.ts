import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import {
  teamCommandHandlers,
  teamQueryHandlers,
} from '../../adapters/inbound/cqrs/index.js';
import { TeamReadModelModule } from '../team-read-model/team-read-model.module.js';
import { PersonalSettingsModule } from '../personal-settings/personal-settings.module.js';
import { TeamStorageModule } from '../team-storage/team-storage.module.js';

@Module({
  imports: [CqrsModule, TeamStorageModule, PersonalSettingsModule, TeamReadModelModule],
  providers: [
    ...teamCommandHandlers,
    ...teamQueryHandlers,
  ],
  exports: [CqrsModule],
})
export class TeamCqrsModule {}
