import type {
  PersonalAgentSettingsDto,
  PersonalSettingsDto,
} from '../../../read-model.js';
import type { UpdatePersonalSettingsDto } from '../../../domain/personal-settings/personal-settings.js';

export type { UpdatePersonalSettingsDto } from '../../../domain/personal-settings/personal-settings.js';
export { UpdatePersonalSettingsSchema } from '../../../domain/personal-settings/personal-settings.js';

export interface UpdatePersonalSettings {
  conduct(input: UpdatePersonalSettingsDto): Promise<PersonalSettingsDto>;
}

export interface UpdatePersonalAgentSettingsInput {
  readonly userId: string;
  readonly overrides?: PersonalAgentSettingsDto['overrides'];
  readonly modelAuth?: PersonalAgentSettingsDto['modelAuth'];
}

export interface UpdatePersonalAgentSettings {
  conduct(input: UpdatePersonalAgentSettingsInput): Promise<PersonalAgentSettingsDto>;
}
