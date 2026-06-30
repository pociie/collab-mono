import type { PersonalSettingsView } from './personal-settings-reader.js';

export interface PersonalSettingsWriter {
  save(settings: PersonalSettingsView): Promise<void>;
}
