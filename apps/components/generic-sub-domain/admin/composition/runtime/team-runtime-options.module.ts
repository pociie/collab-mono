import 'reflect-metadata';
import { type DynamicModule, Global, Module } from '@nestjs/common';
import {
  TEAM_RUNTIME_OPTIONS,
  type ResolvedTeamRuntimeModuleOptions,
} from './team-runtime.options.js';

@Global()
@Module({})
export class TeamRuntimeOptionsModule {
  static register(options: ResolvedTeamRuntimeModuleOptions): DynamicModule {
    return {
      module: TeamRuntimeOptionsModule,
      providers: [
        {
          provide: TEAM_RUNTIME_OPTIONS,
          useValue: options,
        },
      ],
      exports: [TEAM_RUNTIME_OPTIONS],
    };
  }
}
