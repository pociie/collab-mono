import 'reflect-metadata';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Patch,
  Query,
  Req,
  Inject,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type {
  TeamDashboardSummaryDto,
  TeamNavigationDto,
  WorkAreaCatalogDto,
  WorkspaceContextDto,
  TeamAgentSettingsDto,
} from '@collab/app-admin';
import type {
  PersonalSettingsDto,
  UpdatePersonalSettingsInput,
  PersonalAgentSettingsDto,
} from '../../outbound/personal-settings/personal-settings.service.js';
import type { PluginSettingsDto } from '@collab/app-admin';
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
import {
  isAuthorizedPersonalSettingsRequest,
  type PersonalSettingsAuthRequest,
} from './personal-settings-auth.js';

@Controller('team')
export class TeamController {
  constructor(
    @Inject(CommandBus)
    private readonly commandBus: CommandBus,
    @Inject(QueryBus)
    private readonly queryBus: QueryBus,
  ) {}

  @Get('navigation')
  async getNavigation(@Query('activeTeamId') activeTeamId?: string): Promise<TeamNavigationDto> {
    return this.queryBus.execute<ReadTeamNavigationQuery, TeamNavigationDto>(
      new ReadTeamNavigationQuery(activeTeamId),
    );
  }

  @Get('dashboard-summary')
  async getDashboardSummary(@Query('teamId') teamId: string): Promise<TeamDashboardSummaryDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }

    return this.queryBus.execute<ReadTeamDashboardSummaryQuery, TeamDashboardSummaryDto>(
      new ReadTeamDashboardSummaryQuery(teamId),
    );
  }

  @Get('personal-settings')
  async getPersonalSettings(
    @Req() request: PersonalSettingsAuthRequest,
    @Query('userId') userId: string,
  ): Promise<PersonalSettingsDto> {
    if (!userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    requirePersonalSettingsAccess(request, userId, 'GET', '/team/personal-settings');
    return this.queryBus.execute<ReadPersonalSettingsQuery, PersonalSettingsDto>(
      new ReadPersonalSettingsQuery(userId),
    );
  }

  @Patch('personal-settings')
  @HttpCode(200)
  async updatePersonalSettings(
    @Req() request: PersonalSettingsAuthRequest,
    @Body() body: UpdatePersonalSettingsInput,
  ): Promise<PersonalSettingsDto> {
    if (!body?.userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    requirePersonalSettingsAccess(request, body.userId, 'PATCH', '/team/personal-settings');
    return this.commandBus.execute<UpdatePersonalSettingsCommand, PersonalSettingsDto>(
      new UpdatePersonalSettingsCommand(body),
    );
  }

  @Get('work-areas')
  async getWorkAreas(@Query('teamId') teamId: string): Promise<WorkAreaCatalogDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadTeamWorkAreasQuery, WorkAreaCatalogDto>(
      new ReadTeamWorkAreasQuery(teamId),
    );
  }

  @Get('workspace-context')
  async getWorkspaceContext(
    @Query('teamId') teamId: string,
    @Query('userId') userId: string,
  ): Promise<WorkspaceContextDto> {
    if (!teamId || !userId) {
      throw new HttpException('teamId and userId are required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadTeamWorkspaceContextQuery, WorkspaceContextDto>(
      new ReadTeamWorkspaceContextQuery({ teamId, userId }),
    );
  }

  @Get('agent-settings')
  async getAgentSettings(@Query('teamId') teamId: string): Promise<TeamAgentSettingsDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadTeamAgentSettingsQuery, TeamAgentSettingsDto>(
      new ReadTeamAgentSettingsQuery(teamId),
    );
  }

  @Patch('agent-settings')
  @HttpCode(200)
  async updateAgentSettings(
    @Query('teamId') teamId: string,
    @Body() body: Partial<TeamAgentSettingsDto>,
  ): Promise<TeamAgentSettingsDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    return this.commandBus.execute<UpdateTeamAgentSettingsCommand, TeamAgentSettingsDto>(
      new UpdateTeamAgentSettingsCommand({ teamId, patch: body }),
    );
  }

  @Get('personal-agent-settings')
  async getPersonalAgentSettings(
    @Req() request: PersonalSettingsAuthRequest,
    @Query('userId') userId: string,
  ): Promise<PersonalAgentSettingsDto> {
    if (!userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    requirePersonalSettingsAccess(request, userId, 'GET', '/team/personal-agent-settings');
    return this.queryBus.execute<ReadPersonalAgentSettingsQuery, PersonalAgentSettingsDto>(
      new ReadPersonalAgentSettingsQuery(userId),
    );
  }

  @Patch('personal-agent-settings')
  @HttpCode(200)
  async updatePersonalAgentSettings(
    @Req() request: PersonalSettingsAuthRequest,
    @Query('userId') userId: string,
    @Body() body: Partial<PersonalAgentSettingsDto>,
  ): Promise<PersonalAgentSettingsDto> {
    if (!userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    requirePersonalSettingsAccess(request, userId, 'PATCH', '/team/personal-agent-settings');
    return this.commandBus.execute<UpdatePersonalAgentSettingsCommand, PersonalAgentSettingsDto>(
      new UpdatePersonalAgentSettingsCommand({
        userId,
        overrides: body.overrides,
        modelAuth: body.modelAuth,
      }),
    );
  }

  /**
   * Returns the raw (unfiltered) slotPluginMap for a user.
   * Called by the plugin catalog gRPC service to read source data;
   * serviceId filtering is done by that service's use-case layer.
   */
  @Get('user-slot-plugin-map')
  async getUserSlotPluginMap(
    @Query('userId') userId: string,
  ): Promise<{ userId: string; slotPluginMap: Record<string, string[]> }> {
    if (!userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<
      ReadUserSlotPluginMapQuery,
      { userId: string; slotPluginMap: Record<string, string[]> }
    >(new ReadUserSlotPluginMapQuery(userId));
  }

  /**
   * Returns slotPluginMap filtered to only the slots that belong to the given
   * serviceId. RSC services call this during rendering instead of the heavy
   * workspace-context endpoint.
   */
  @Get('plugin-settings')
  async getPluginSettings(
    @Query('userId') userId: string,
    @Query('serviceId') serviceId: string,
  ): Promise<PluginSettingsDto> {
    if (!userId || !serviceId) {
      throw new HttpException('userId and serviceId are required', HttpStatus.BAD_REQUEST);
    }
    return this.queryBus.execute<ReadPluginSettingsQuery, PluginSettingsDto>(
      new ReadPluginSettingsQuery({ userId, serviceId }),
    );
  }

  @Get('health')
  @HttpCode(200)
  health(): Promise<{ ok: boolean }> {
    return this.queryBus.execute<ReadTeamHealthQuery, { ok: boolean }>(new ReadTeamHealthQuery());
  }
}

function requirePersonalSettingsAccess(
  request: PersonalSettingsAuthRequest,
  userId: string,
  method: 'GET' | 'PATCH',
  path: '/team/personal-settings' | '/team/personal-agent-settings',
): void {
  if (isAuthorizedPersonalSettingsRequest({ request, userId, method, path })) return;
  throw new HttpException('Personal settings access is not authorized', HttpStatus.FORBIDDEN);
}
