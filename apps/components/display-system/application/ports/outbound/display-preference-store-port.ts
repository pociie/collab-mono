import type { DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';

export interface DisplayPreferenceStorePort {
  read(): Partial<DisplayPrefsSnapshot> | null;
  write(preferences: DisplayPrefsSnapshot): void;
}
