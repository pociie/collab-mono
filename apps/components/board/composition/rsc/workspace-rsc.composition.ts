import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createTeamServiceClient } from '@collab/app-team-api';
import { createWorkspaceServiceClient } from '../../adapters/outbound/http-client/index.js';
import type { ProjectSnapshotRouteOptions } from '../../adapters/inbound/rsc/server/project-snapshot.route.js';
import type { WorkspaceRscRouteOptions } from '../../adapters/inbound/rsc/server/workspace-rsc.route.js';

export const WORKSPACE_RSC_ROUTE_OPTIONS = Symbol('WORKSPACE_RSC_ROUTE_OPTIONS');

export interface WorkspaceRscRouteOptionsBundle {
  workspace: WorkspaceRscRouteOptions;
  projectSnapshot: ProjectSnapshotRouteOptions;
}

@Module({
  providers: [
    {
      provide: WORKSPACE_RSC_ROUTE_OPTIONS,
      useFactory: (): WorkspaceRscRouteOptionsBundle => {
        const workspaceClient = createWorkspaceServiceClient({
          baseUrl: process.env['WORKSPACE_SERVICE_URL'] ?? 'http://localhost:3002',
        });
        const teamClient = createTeamServiceClient({
          baseUrl: process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003',
        });

        return {
          workspace: {
            workspaceClient,
            teamClient,
            viewerUserId: process.env['VIEWER_USER_ID'],
          },
          projectSnapshot: {
            workspaceClient,
            teamClient,
          },
        };
      },
    },
  ],
  exports: [WORKSPACE_RSC_ROUTE_OPTIONS],
})
export class WorkspaceRscCompositionModule {}

let routeOptionsPromise: Promise<WorkspaceRscRouteOptionsBundle> | undefined;

export async function getWorkspaceRscRouteOptions(): Promise<WorkspaceRscRouteOptionsBundle> {
  routeOptionsPromise ??= NestFactory
    .createApplicationContext(WorkspaceRscCompositionModule, { logger: false })
    .then(context => context.get<WorkspaceRscRouteOptionsBundle>(WORKSPACE_RSC_ROUTE_OPTIONS));
  return routeOptionsPromise;
}
