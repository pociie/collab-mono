import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createTeamServiceClient } from '../../adapters/outbound/http-client/index.js';
import type { TeamRscRouteOptions } from '../../adapters/inbound/rsc/server/team-rsc.route.js';

export const TEAM_RSC_ROUTE_OPTIONS = Symbol('TEAM_RSC_ROUTE_OPTIONS');

@Module({
  providers: [
    {
      provide: TEAM_RSC_ROUTE_OPTIONS,
      useFactory: (): TeamRscRouteOptions => {
        const teamServiceUrl = process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003';
        const workspaceServiceUrl =
          process.env['WORKSPACE_SERVICE_URL'] ?? 'http://localhost:3002';

        return {
          teamClient: createTeamServiceClient({ baseUrl: teamServiceUrl }),
          teamServiceUrl,
          workspaceServiceUrl,
          activeUserId: process.env['ACTIVE_USER_ID'],
        };
      },
    },
  ],
  exports: [TEAM_RSC_ROUTE_OPTIONS],
})
export class TeamRscCompositionModule {}

let routeOptionsPromise: Promise<TeamRscRouteOptions> | undefined;

export async function getTeamRscRouteOptions(): Promise<TeamRscRouteOptions> {
  routeOptionsPromise ??= NestFactory
    .createApplicationContext(TeamRscCompositionModule, { logger: false })
    .then(context => context.get<TeamRscRouteOptions>(TEAM_RSC_ROUTE_OPTIONS));
  return routeOptionsPromise;
}
