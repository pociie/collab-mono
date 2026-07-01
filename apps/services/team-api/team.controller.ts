import 'reflect-metadata';
import { Controller, Get, Patch, Query, Body, HttpCode, HttpException, HttpStatus } from '@nestjs/common';
import type {
  TeamDashboardSummaryDto,
  TeamNavigationDto,
  WorkAreaCatalogDto,
  WorkspaceContextDto,
  TeamAgentSettingsDto,
} from '@collab/team-contracts';
import { TeamReadRepository } from './store/team-read.repository.js';
import {
  PersonalSettingsService,
  type PersonalSettingsDto,
  type UpdatePersonalSettingsInput,
  type PersonalAgentSettingsDto,
} from './store/personal-settings.service.js';
import { PluginSettingsService } from './store/plugin-settings.service.js';
import type { PluginSettingsDto } from '@collab/team-contracts';

@Controller('team')
export class TeamController {
  constructor(
    private readonly teams: TeamReadRepository,
    private readonly personalSettings: PersonalSettingsService,
    private readonly pluginSettings: PluginSettingsService,
  ) {}

  @Get('navigation')
  async getNavigation(@Query('activeTeamId') activeTeamId?: string): Promise<TeamNavigationDto> {
    await this.teams.ensureFresh();
    if (this.teams.status.error && this.teams.status.teamCount === 0) {
      throw new HttpException(
        this.teams.status.error,
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    return this.teams.findNavigation(activeTeamId);
  }

  @Get('dashboard-summary')
  async getDashboardSummary(@Query('teamId') teamId: string): Promise<TeamDashboardSummaryDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }

    await this.teams.ensureFresh();
    const dashboard = this.teams.findDashboard(teamId);
    if (!dashboard) {
      if (this.teams.status.error) {
        throw new HttpException(
          this.teams.status.error,
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      throw new HttpException('team not found', HttpStatus.NOT_FOUND);
    }
    return dashboard;
  }

  @Get('personal-settings')
  async getPersonalSettings(
    @Query('userId') userId: string,
  ): Promise<PersonalSettingsDto> {
    if (!userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    const settings = await this.personalSettings.findByUser(userId);
    if (!settings) {
      throw new HttpException('personal settings not found', HttpStatus.NOT_FOUND);
    }
    return settings;
  }

  @Patch('personal-settings')
  @HttpCode(200)
  async updatePersonalSettings(
    @Body() body: UpdatePersonalSettingsInput,
  ): Promise<PersonalSettingsDto> {
    if (!body?.userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    await this.teams.ensureFresh();
    const allTeams = await this.teams.allTeams();
    return this.personalSettings.update(body, allTeams);
  }

  @Get('work-areas')
  async getWorkAreas(@Query('teamId') teamId: string): Promise<WorkAreaCatalogDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    await this.teams.ensureFresh();
    const catalog = this.teams.findWorkAreaCatalog(teamId);
    if (!catalog) {
      throw new HttpException('team not found', HttpStatus.NOT_FOUND);
    }
    return catalog;
  }

  @Get('workspace-context')
  async getWorkspaceContext(
    @Query('teamId') teamId: string,
    @Query('userId') userId: string,
  ): Promise<WorkspaceContextDto> {
    if (!teamId || !userId) {
      throw new HttpException('teamId and userId are required', HttpStatus.BAD_REQUEST);
    }
    await this.teams.ensureFresh();
    const ctx = this.teams.findWorkspaceContext(teamId, userId);
    if (!ctx) {
      throw new HttpException('team not found', HttpStatus.NOT_FOUND);
    }
    const settings = await this.personalSettings.findByUser(userId);
    if (!settings) return ctx;
    return {
      ...ctx,
      personalContext: {
        userId,
        activeTeamId: settings.activeTeamId || teamId,
        activeProjectId: settings.activeProjectId || ctx.personalContext.activeProjectId,
        assignedWorkAreaIds: settings.assignedWorkAreaIds,
        role: settings.role ?? ctx.personalContext.role,
        slotPluginMap: settings.slotPluginMap,
      },
    };
  }

  @Get('agent-settings')
  async getAgentSettings(@Query('teamId') teamId: string): Promise<TeamAgentSettingsDto> {
    if (!teamId) {
      throw new HttpException('teamId is required', HttpStatus.BAD_REQUEST);
    }
    return this.teams.findAgentSettings(teamId);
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
    const current = await this.teams.findAgentSettings(teamId);
    const merged: TeamAgentSettingsDto = {
      teamId,
      defaultModel:   body.defaultModel   ?? current.defaultModel,
      modelProviders: body.modelProviders ?? current.modelProviders,
      entries:        body.entries        ?? current.entries,
      declarations:   body.declarations   ?? current.declarations,
      contextEvidence: body.contextEvidence ?? current.contextEvidence,
    };
    await this.teams.updateAgentSettings(merged);
    return merged;
  }

  @Get('personal-agent-settings')
  async getPersonalAgentSettings(
    @Query('userId') userId: string,
  ): Promise<PersonalAgentSettingsDto> {
    if (!userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    const settings = await this.personalSettings.findAgentSettingsByUser(userId);
    if (!settings) {
      return this.personalSettings.defaultAgentSettingsForUser(userId);
    }
    return settings;
  }

  @Patch('personal-agent-settings')
  @HttpCode(200)
  async updatePersonalAgentSettings(
    @Query('userId') userId: string,
    @Body() body: Partial<PersonalAgentSettingsDto>,
  ): Promise<PersonalAgentSettingsDto> {
    if (!userId) {
      throw new HttpException('userId is required', HttpStatus.BAD_REQUEST);
    }
    return this.personalSettings.updateAgentSettings({
      userId,
      overrides: body.overrides,
      modelAuth: body.modelAuth,
    });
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
    const settings = await this.personalSettings.findByUser(userId);
    return { userId, slotPluginMap: settings?.slotPluginMap ?? {} };
  }

  /**
   * Returns slotPluginMap filtered to only the slots that belong to the given
   * serviceId. RSC services call this during rendering instead of the heavy
   * workspace-context endpoint.
   */
  @Get('plugin-settings')
  async getPluginSettings(
    @Query('userId')    userId:    string,
    @Query('serviceId') serviceId: string,
  ): Promise<PluginSettingsDto> {
    if (!userId || !serviceId) {
      throw new HttpException('userId and serviceId are required', HttpStatus.BAD_REQUEST);
    }
    return this.pluginSettings.getSlotPluginMap.execute({ userId, serviceId });
  }

  @Get('health')
  @HttpCode(200)
  health(): { ok: boolean } {
    return { ok: true };
  }
}
