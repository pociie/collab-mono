import { sanitizeDisplayPrefs, type DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import type { DisplayPreferenceStorePort } from '../../ports/outbound/display-preference-store-port.js';

export function updateDisplayPreferences(
  current: DisplayPrefsSnapshot,
  patch: Partial<DisplayPrefsSnapshot>,
  store?: DisplayPreferenceStorePort | null,
): DisplayPrefsSnapshot {
  const next = sanitizeDisplayPrefs({ ...current, ...patch });
  store?.write(next);
  return next;
}
