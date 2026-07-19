import type { PersonalSettingsDto } from '../../../read-model.js';

export interface PersonalSettingsReader {
  findByUser(userId: string): Promise<PersonalSettingsDto | undefined>;
}
