import { LocalCliAuthService } from '../../adapters/outbound/personal-settings/local-cli-auth.service.js';
import { PersonalSettingsService } from '../../adapters/outbound/personal-settings/personal-settings.service.js';
import { PluginSettingsService } from '../../adapters/outbound/personal-settings/plugin-settings.service.js';

export const TEAM_SETTINGS_PROVIDERS = [
  LocalCliAuthService,
  PersonalSettingsService,
  PluginSettingsService,
];
