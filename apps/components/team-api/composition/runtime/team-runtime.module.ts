import 'reflect-metadata';
import { DynamicModule, Module } from '@nestjs/common';
import {
  resolveTeamRuntimeOptions,
  type TeamRuntimeModuleOptions,
} from './team-runtime.options.js';
import { TeamRuntimeBootstrapper } from './team-runtime.bootstrapper.js';
import { TeamReadModelModule } from '../team-read-model/team-read-model.module.js';
import { TeamCqrsModule } from '../cqrs/team-cqrs.module.js';
import { TeamRuntimeOptionsModule } from './team-runtime-options.module.js';
import { PersonalSettingsModule } from '../personal-settings/personal-settings.module.js';
import { TeamStorageModule } from '../team-storage/team-storage.module.js';

@Module({})
export class TeamRuntimeModule {
  static forRoot(options: TeamRuntimeModuleOptions = {}): DynamicModule {
    const runtimeOptions = resolveTeamRuntimeOptions(options);
    return {
      module: TeamRuntimeModule,
      imports: [
        TeamRuntimeOptionsModule.register(runtimeOptions),
        TeamStorageModule,
        PersonalSettingsModule,
        TeamReadModelModule,
        TeamCqrsModule,
      ],
      providers: [TeamRuntimeBootstrapper],
      exports: [
        TeamStorageModule,
        PersonalSettingsModule,
        TeamReadModelModule,
        TeamCqrsModule,
      ],
    };
  }
}
