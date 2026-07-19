import type {
  PersonalAgentSettingsDto,
  PersonalSettingsDto,
  PluginSettingsDto,
} from '../../../read-model.js';

export interface ReadPersonalSettingsInput {
  readonly userId: string;
}

export interface ReadPersonalSettings {
  conduct(input: ReadPersonalSettingsInput): Promise<PersonalSettingsDto>;
}

export interface ReadPersonalAgentSettings {
  conduct(input: ReadPersonalSettingsInput): Promise<PersonalAgentSettingsDto>;
}

export interface ReadUserSlotPluginMap {
  conduct(input: ReadPersonalSettingsInput): Promise<{
    readonly userId: string;
    readonly slotPluginMap: Record<string, string[]>;
  }>;
}

export interface ReadPluginSettingsInput {
  readonly userId: string;
  readonly serviceId: string;
}

export interface ReadPluginSettings {
  conduct(input: ReadPluginSettingsInput): Promise<PluginSettingsDto>;
}
