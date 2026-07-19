import { TEAM_QUERY_PROVIDERS } from './team-read-model/team-read-model.providers.js';
import { TEAM_SETTINGS_PROVIDERS } from './personal-settings/personal-settings.providers.js';
import { TEAM_STORAGE_PROVIDERS } from './team-storage/team-storage.providers.js';

export const TEAM_API_PROVIDERS = [
  ...TEAM_STORAGE_PROVIDERS,
  ...TEAM_SETTINGS_PROVIDERS,
  ...TEAM_QUERY_PROVIDERS,
];
