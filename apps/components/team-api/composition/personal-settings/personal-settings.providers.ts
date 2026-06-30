import { PersonalSettingsService } from '../../adapters/outbound/personal-settings/personal-settings.service.js';
import { PluginSettingsService } from '../../adapters/outbound/personal-settings/plugin-settings.service.js';

export const TEAM_SETTINGS_PROVIDERS = [
  PersonalSettingsService,
  PluginSettingsService,
];
