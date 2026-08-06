import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createTeamServiceClient } from '../../adapters/outbound/http-client/index.js';
import type { TeamRscRouteOptions } from '../../adapters/inbound/rsc/server/team-rsc.route.js';
import type { AuthSessionDto } from '../../application/security-control/security-http.contracts.js';
import type { RequestAuthority } from '../../application/security-control/request-authority.js';

export const TEAM_RSC_ROUTE_OPTIONS = Symbol('TEAM_RSC_ROUTE_OPTIONS');

@Module({
  providers: [
    {
      provide: TEAM_RSC_ROUTE_OPTIONS,
      useFactory: (): TeamRscRouteOptions => {
        const teamServiceUrl = process.env['TEAM_SERVICE_URL'] ?? 'http://localhost:3003';
        const workspaceServiceUrl = process.env['WORKSPACE_SERVICE_URL'] ?? 'http://localhost:3002';

        return {
          teamClient: createTeamServiceClient({ baseUrl: teamServiceUrl }),
          teamClientForRequest: request =>
            createTeamServiceClient({
              baseUrl: teamServiceUrl,
              fetch: (input, init) =>
                fetch(input, {
                  ...init,
                  headers: forwardedCookieHeaders(request, init?.headers),
                }),
            }),
          resolveAuthority: request => resolveBrowserAuthority(teamServiceUrl, request),
          teamServiceUrl,
          workspaceServiceUrl,
        };
      },
    },
  ],
  exports: [TEAM_RSC_ROUTE_OPTIONS],
})
export class TeamRscCompositionModule {}

let routeOptionsPromise: Promise<TeamRscRouteOptions> | undefined;

export async function getTeamRscRouteOptions(): Promise<TeamRscRouteOptions> {
  routeOptionsPromise ??= NestFactory.createApplicationContext(TeamRscCompositionModule, {
    logger: false,
  }).then(context => context.get<TeamRscRouteOptions>(TEAM_RSC_ROUTE_OPTIONS));
  return routeOptionsPromise;
}

async function resolveBrowserAuthority(
  teamServiceUrl: string,
  request: Request,
): Promise<RequestAuthority> {
  const response = await fetch(`${teamServiceUrl}/auth/session`, {
    cache: 'no-store',
    headers: forwardedCookieHeaders(request),
  });
  if (!response.ok) return { kind: 'public' };

  const session = (await response.json()) as AuthSessionDto;
  if (!session.authenticated) return { kind: 'public' };
  return {
    kind: 'browser',
    // The opaque token is deliberately not copied into the authority value.
    sessionId: 'team-rsc-forwarded-session',
    principalId: session.user.userId,
    memberships: session.memberships,
    systemPermissions: session.capabilities.system,
  };
}

function forwardedCookieHeaders(request: Request, existing?: HeadersInit): Headers {
  const headers = new Headers(existing);
  const cookie = request.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);
  return headers;
}
