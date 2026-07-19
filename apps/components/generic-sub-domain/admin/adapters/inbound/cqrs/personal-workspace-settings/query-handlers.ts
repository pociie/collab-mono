import { HttpException, HttpStatus, Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import { PersonalSettingsService } from '../../../outbound/personal-settings/personal-settings.service.js';
import { PluginSettingsService } from '../../../outbound/personal-settings/plugin-settings.service.js';
import {
  ReadPersonalAgentSettingsQuery,
  ReadPersonalSettingsQuery,
  ReadPluginSettingsQuery,
  ReadUserSlotPluginMapQuery,
} from './queries.js';

@QueryHandler(ReadPersonalSettingsQuery)
export class ReadPersonalSettingsHandler implements IQueryHandler<ReadPersonalSettingsQuery> {
  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
  ) {}
  async execute(query: ReadPersonalSettingsQuery) {
    const settings = await this.personalSettings.findByUser(query.userId);
    if (!settings) {
      throw new HttpException('personal settings not found', HttpStatus.NOT_FOUND);
    }
    return settings;
  }
}

@QueryHandler(ReadPersonalAgentSettingsQuery)
export class ReadPersonalAgentSettingsHandler implements IQueryHandler<ReadPersonalAgentSettingsQuery> {
  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
  ) {}
  async execute(query: ReadPersonalAgentSettingsQuery) {
    const settings = await this.personalSettings.findAgentSettingsByUser(query.userId);
    if (!settings) {
      return this.personalSettings.defaultAgentSettingsForUser(query.userId);
    }
    return settings;
  }
}

@QueryHandler(ReadUserSlotPluginMapQuery)
export class ReadUserSlotPluginMapHandler implements IQueryHandler<ReadUserSlotPluginMapQuery> {
  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
  ) {}
  async execute(query: ReadUserSlotPluginMapQuery) {
    const settings = await this.personalSettings.findByUser(query.userId);
    return { userId: query.userId, slotPluginMap: settings?.slotPluginMap ?? {} };
  }
}

@QueryHandler(ReadPluginSettingsQuery)
export class ReadPluginSettingsHandler implements IQueryHandler<ReadPluginSettingsQuery> {
  constructor(
    @Inject(PluginSettingsService)
    private readonly pluginSettings: PluginSettingsService,
  ) {}
  execute(query: ReadPluginSettingsQuery) {
    return this.pluginSettings.getSlotPluginMap.execute(query.input);
  }
}

export const personalWorkspaceSettingsQueryHandlers = [
  ReadPersonalSettingsHandler,
  ReadPersonalAgentSettingsHandler,
  ReadUserSlotPluginMapHandler,
  ReadPluginSettingsHandler,
];
