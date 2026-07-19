import { DISPLAY_DEFAULTS, sanitizeDisplayPrefs, type DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import type { DisplayPreferenceStorePort } from '../../ports/outbound/display-preference-store-port.js';

export function readDisplayPreferences(store: DisplayPreferenceStorePort | null | undefined): DisplayPrefsSnapshot {
  return sanitizeDisplayPrefs(store?.read() ?? DISPLAY_DEFAULTS);
}
