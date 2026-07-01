import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createDaprServiceInvocationUrl } from '@collab/app-infra/dapr/invocation';
import { createTeamServiceClient } from '../../adapters/outbound/http-client/index.js';
import type { TeamRscRouteOptions } from '../../adapters/inbound/rsc/server/team-rsc.route.js';

export const TEAM_RSC_ROUTE_OPTIONS = Symbol('TEAM_RSC_ROUTE_OPTIONS');

@Module({
  providers: [
    {
      provide: TEAM_RSC_ROUTE_OPTIONS,
      useFactory: (): TeamRscRouteOptions => {
        const teamServiceUrl = createDaprServiceInvocationUrl({
          appId: process.env['TEAM_APP_ID'] ?? 'team-api',
        });
        const workspaceServiceUrl = createDaprServiceInvocationUrl({
          appId: process.env['WORKSPACE_APP_ID'] ?? 'workspace-api',
        });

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
