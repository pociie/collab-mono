import { PersonalSettingsService } from '../store/personal-settings.service.js';
import { PluginSettingsService } from '../store/plugin-settings.service.js';
import { LocalCliAuthService } from '../store/local-cli-auth.service.js';
import { StorageConfigService } from '../store/storage-config.service.js';
import { TeamReadRepository } from '../store/team-read.repository.js';

export const TEAM_API_PROVIDERS = [
  StorageConfigService,
  LocalCliAuthService,
  TeamReadRepository,
  PersonalSettingsService,
  PluginSettingsService,
];
