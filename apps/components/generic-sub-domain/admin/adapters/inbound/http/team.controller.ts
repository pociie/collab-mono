import 'reflect-metadata';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type {
  PluginSettingsDto,
  TeamAgentSettingsDto,
  TeamDashboardSummaryDto,
  TeamNavigationDto,
  WorkAreaCatalogDto,
  WorkspaceContextDto,
} from '@collab/app-admin';
import type {
  PersonalAgentSettingsDto,
  PersonalSettingsDto,
  UpdatePersonalSettingsInput,
} from '../../outbound/personal-settings/personal-settings.service.js';
import {
  ReadTeamDashboardSummaryQuery,
  ReadTeamHealthQuery,
  ReadTeamNavigationQuery,
  ReadTeamWorkAreasQuery,
  ReadTeamWorkspaceContextQuery,
} from '../cqrs/team-read-model/index.js';
import {
  ReadTeamAgentSettingsQuery,
  UpdateTeamAgentSettingsCommand,
} from '../cqrs/team-agent-settings/index.js';
import {
  ReadPersonalAgentSettingsQuery,
  ReadPersonalSettingsQuery,
  ReadPluginSettingsQuery,
  ReadUserSlotPluginMapQuery,
  UpdatePersonalAgentSettingsCommand,
  UpdatePersonalSettingsCommand,
} from '../cqrs/personal-workspace-settings/index.js';
import type {
  AuthorizedMembership,
  RequestAuthority,
} from '../../../application/security-control/request-authority.js';
import {
  requireBrowserMutationOrigin,
  requirePrincipalAuthority,
  requireTeamAuthority,
  resolveAuthorityOrThrow,
} from './security/authorization-http.js';
import type { SecurityHttpRequest } from './security/http-types.js';
import { RequestAuthorityHttpResolver } from './security/request-authority-http-resolver.js';
import { safeHttpException } from './security/safe-http-error.js';
import { SecurityHttpPolicy } from './security/security-http-policy.js';

@Controller('team')
export class TeamController {
  constructor(
    @Inject(CommandBus) private readonly commandBus: CommandBus,
    @Inject(QueryBus) private readonly queryBus: QueryBus,
    @Inject(RequestAuthorityHttpResolver)
    private readonly authorities: RequestAuthorityHttpResolver,
    @Inject(SecurityHttpPolicy) private readonly policy: SecurityHttpPolicy,
  ) {}

  @Get('navigation')
  async getNavigation(
    @Req() request: SecurityHttpRequest,
    @Query('activeTeamId') activeTeamId?: string,
  ): Promise<TeamNavigationDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    const memberships = requireSubjectMemberships(authority, 'team:read');
    const activeMembership =
      memberships.find(membership => membership.teamId === activeTeamId) ?? memberships[0];
    if (!activeMembership) throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');

    const navigation = await safeOperation(() =>
      this.queryBus.execute<ReadTeamNavigationQuery, TeamNavigationDto>(
        new ReadTeamNavigationQuery(activeMembership.teamId),
      ),
    );
    const allowedTeamIds = new Set(memberships.map(membership => membership.teamId));
    return {
      ...navigation,
      activeTeamId: activeMembership.teamId,
      teams: navigation.teams.filter(team => allowedTeamIds.has(team.id)),
    };
  }

  @Get('dashboard-summary')
  async getDashboardSummary(
    @Req() request: SecurityHttpRequest,
    @Query('teamId') teamId: string,
  ): Promise<TeamDashboardSummaryDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    const decision = requireTeamAuthority(authority, teamId ?? '', 'read', 'team:read');
    const dashboard = await safeOperation(() =>
      this.queryBus.execute<ReadTeamDashboardSummaryQuery, TeamDashboardSummaryDto>(
        new ReadTeamDashboardSummaryQuery(teamId),
      ),
    );
    const allowedProjectIds = new Set(decision.membership.projectIds);
    return {
      ...dashboard,
      projects: dashboard.projects.filter(project => allowedProjectIds.has(project.id)),
    };
  }

  @Get('personal-settings')
  async getPersonalSettings(
    @Req() request: SecurityHttpRequest,
    @Query('userId') userId?: string,
  ): Promise<PersonalSettingsDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    const subject = requirePrincipalAuthority(authority, normalizedOptional(userId), 'team:read');
    return safeOperation(() =>
      this.queryBus.execute<ReadPersonalSettingsQuery, PersonalSettingsDto>(
        new ReadPersonalSettingsQuery(subject.principalId),
      ),
    );
  }

  @Patch('personal-settings')
  @HttpCode(200)
  async updatePersonalSettings(
    @Body() body: UpdatePersonalSettingsInput,
    @Req() request: SecurityHttpRequest,
  ): Promise<PersonalSettingsDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    requireBrowserMutationOrigin(authority, request, this.policy);
    const subject = requirePrincipalAuthority(
      authority,
      normalizedOptional(body?.userId),
      'team:write',
    );
    validatePersonalScope(authority, body?.activeTeamId, body?.activeProjectId);

    return safeOperation(() =>
      this.commandBus.execute<UpdatePersonalSettingsCommand, PersonalSettingsDto>(
        new UpdatePersonalSettingsCommand({
          ...body,
          userId: subject.principalId,
          // A compatibility display field is never accepted as membership authority.
          role: undefined,
        }),
      ),
    );
  }

  @Get('work-areas')
  async getWorkAreas(
    @Req() request: SecurityHttpRequest,
    @Query('teamId') teamId: string,
  ): Promise<WorkAreaCatalogDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    requireTeamAuthority(authority, teamId ?? '', 'read', 'team:read');
    return safeOperation(() =>
      this.queryBus.execute<ReadTeamWorkAreasQuery, WorkAreaCatalogDto>(
        new ReadTeamWorkAreasQuery(teamId),
      ),
    );
  }

  @Get('workspace-context')
  async getWorkspaceContext(
    @Req() request: SecurityHttpRequest,
    @Query('teamId') teamId: string,
    @Query('userId') userId?: string,
  ): Promise<WorkspaceContextDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    const decision = requireTeamAuthority(authority, teamId ?? '', 'read', 'team:read');
    const subject = requirePrincipalAuthority(authority, normalizedOptional(userId), 'team:read');
    const context = await safeOperation(() =>
      this.queryBus.execute<ReadTeamWorkspaceContextQuery, WorkspaceContextDto>(
        new ReadTeamWorkspaceContextQuery({ teamId, userId: subject.principalId }),
      ),
    );
    return filterWorkspaceContext(context, decision.membership, subject.principalId);
  }

  @Get('agent-settings')
  async getAgentSettings(
    @Req() request: SecurityHttpRequest,
    @Query('teamId') teamId: string,
  ): Promise<TeamAgentSettingsDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    requireTeamAuthority(authority, teamId ?? '', 'read', 'team:read');
    return safeOperation(() =>
      this.queryBus.execute<ReadTeamAgentSettingsQuery, TeamAgentSettingsDto>(
        new ReadTeamAgentSettingsQuery(teamId),
      ),
    );
  }

  @Patch('agent-settings')
  @HttpCode(200)
  async updateAgentSettings(
    @Query('teamId') teamId: string,
    @Body() body: Partial<TeamAgentSettingsDto>,
    @Req() request: SecurityHttpRequest,
  ): Promise<TeamAgentSettingsDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    requireBrowserMutationOrigin(authority, request, this.policy);
    requireTeamAuthority(authority, teamId ?? '', 'write', 'team:write');
    return safeOperation(() =>
      this.commandBus.execute<UpdateTeamAgentSettingsCommand, TeamAgentSettingsDto>(
        new UpdateTeamAgentSettingsCommand({ teamId, patch: body }),
      ),
    );
  }

  @Get('personal-agent-settings')
  async getPersonalAgentSettings(
    @Req() request: SecurityHttpRequest,
    @Query('userId') userId?: string,
  ): Promise<PersonalAgentSettingsDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    const subject = requirePrincipalAuthority(authority, normalizedOptional(userId), 'team:read');
    return safeOperation(() =>
      this.queryBus.execute<ReadPersonalAgentSettingsQuery, PersonalAgentSettingsDto>(
        new ReadPersonalAgentSettingsQuery(subject.principalId),
      ),
    );
  }

  @Patch('personal-agent-settings')
  @HttpCode(200)
  async updatePersonalAgentSettings(
    @Query('userId') userId: string | undefined,
    @Body() body: Partial<PersonalAgentSettingsDto>,
    @Req() request: SecurityHttpRequest,
  ): Promise<PersonalAgentSettingsDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    requireBrowserMutationOrigin(authority, request, this.policy);
    const subject = requirePrincipalAuthority(authority, normalizedOptional(userId), 'team:write');
    return safeOperation(() =>
      this.commandBus.execute<UpdatePersonalAgentSettingsCommand, PersonalAgentSettingsDto>(
        new UpdatePersonalAgentSettingsCommand({
          userId: subject.principalId,
          overrides: body.overrides,
          modelAuth: body.modelAuth,
        }),
      ),
    );
  }

  @Get('user-slot-plugin-map')
  async getUserSlotPluginMap(
    @Req() request: SecurityHttpRequest,
    @Query('userId') userId?: string,
  ): Promise<{ userId: string; slotPluginMap: Record<string, string[]> }> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    if (authority.kind !== 'service') {
      if (authority.kind === 'public' || authority.kind === 'setup') {
        throw safeHttpException(HttpStatus.UNAUTHORIZED, 'auth.unauthenticated');
      }
      throw safeHttpException(HttpStatus.FORBIDDEN, 'auth.forbidden');
    }
    const subject = requirePrincipalAuthority(authority, normalizedOptional(userId), 'team:read');
    return safeOperation(() =>
      this.queryBus.execute<
        ReadUserSlotPluginMapQuery,
        { userId: string; slotPluginMap: Record<string, string[]> }
      >(new ReadUserSlotPluginMapQuery(subject.principalId)),
    );
  }

  @Get('plugin-settings')
  async getPluginSettings(
    @Req() request: SecurityHttpRequest,
    @Query('userId') userId: string | undefined,
    @Query('serviceId') serviceId: string,
  ): Promise<PluginSettingsDto> {
    const authority = await resolveAuthorityOrThrow(this.authorities, request);
    const subject = requirePrincipalAuthority(authority, normalizedOptional(userId), 'team:read');
    if (!safeIdentifier(serviceId)) {
      throw safeHttpException(HttpStatus.BAD_REQUEST, 'request.invalid');
    }
    return safeOperation(() =>
      this.queryBus.execute<ReadPluginSettingsQuery, PluginSettingsDto>(
        new ReadPluginSettingsQuery({ userId: subject.principalId, serviceId }),
      ),
    );
  }

  @Get('health')
  @HttpCode(200)
  health(): Promise<{ ok: boolean }> {
    return this.queryBus.execute<ReadTeamHealthQuery, { ok: boolean }>(new ReadTeamHealthQuery());
  }
}

function requireSubjectMemberships(
  authority: RequestAuthority,
  capability: 'team:read' | 'team:write',
): readonly AuthorizedMembership[] {
  requirePrincipalAuthority(authority, undefined, capability);
  return authority.kind === 'browser'
    ? authority.memberships
    : authority.kind === 'service' && authority.onBehalfOf
      ? authority.onBehalfOf.memberships
      : [];
}

function validatePersonalScope(
  authority: RequestAuthority,
  teamId?: string,
  projectId?: string,
): void {
  if (!teamId && !projectId) return;
  if (!teamId) throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
  const decision = requireTeamAuthority(authority, teamId, 'read', 'team:read');
  if (projectId && !decision.membership.projectIds.includes(projectId)) {
    throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
  }
}

function filterWorkspaceContext(
  context: WorkspaceContextDto,
  membership: AuthorizedMembership,
  principalId: string,
): WorkspaceContextDto {
  const allowedProjectIds = new Set(membership.projectIds);
  const memberships = context.memberships.filter(item => item.teamId === membership.teamId);
  const visibleUserIds = new Set(memberships.map(item => item.userId));
  return {
    ...context,
    users: context.users.filter(user => visibleUserIds.has(user.userId)),
    teams: context.teams.filter(team => team.teamId === membership.teamId),
    memberships,
    projects: context.projects.filter(
      project => project.teamId === membership.teamId && allowedProjectIds.has(project.projectId),
    ),
    personalContext: {
      ...context.personalContext,
      userId: principalId,
      activeTeamId: membership.teamId,
      activeProjectId: allowedProjectIds.has(context.personalContext.activeProjectId)
        ? context.personalContext.activeProjectId
        : (membership.projectIds[0] ?? ''),
    },
  };
}

async function safeOperation<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof HttpException) {
      if (error.getStatus() === HttpStatus.NOT_FOUND) {
        throw safeHttpException(HttpStatus.NOT_FOUND, 'resource.not-found');
      }
      if (error.getStatus() === HttpStatus.SERVICE_UNAVAILABLE) {
        throw safeHttpException(HttpStatus.SERVICE_UNAVAILABLE, 'internal.unavailable', true);
      }
    }
    throw error;
  }
}

function normalizedOptional(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized || undefined;
}

function safeIdentifier(value: string | undefined): value is string {
  return Boolean(value && value.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value));
}
