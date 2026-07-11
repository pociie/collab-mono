import type { DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import type { DisplayPreferenceStorePort } from '../../../application/ports/outbound/display-preference-store-port.js';

export const DISPLAY_PREF_STORAGE_KEY = 'collab:prefs';

export function createBrowserDisplayPreferenceStore(
  storage: Storage | null | undefined,
  storageKey = DISPLAY_PREF_STORAGE_KEY,
): DisplayPreferenceStorePort {
  return {
    read() {
      if (!storage) return null;
      try {
        const raw = storage.getItem(storageKey);
        return raw ? JSON.parse(raw) as Partial<DisplayPrefsSnapshot> : null;
      } catch {
        return null;
      }
    },
    write(preferences) {
      if (!storage) return;
      try {
        storage.setItem(storageKey, JSON.stringify(preferences));
      } catch {
        // Storage can be blocked in embedded or privacy-restricted contexts.
      }
    },
  };
}
