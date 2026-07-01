import type {
  TeamModelSettings,
} from '../../../../domain/prompt-run/index.js';

export const TEAM_MODEL_SETTINGS_READER = Symbol('TEAM_MODEL_SETTINGS_READER');

export interface TeamModelSettingsReader {
  read(teamId: string, userId: string): Promise<TeamModelSettings>;
}
