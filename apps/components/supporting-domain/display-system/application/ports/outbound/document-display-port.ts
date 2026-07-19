import type { DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';

export interface DocumentDisplayPort {
  apply(preferences: DisplayPrefsSnapshot): void;
}
