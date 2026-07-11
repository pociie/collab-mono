import {
  sanitizeDisplayPrefs,
  type DisplayPrefs,
} from '@collab/app-display-system';
import { getBrowserDisplayRuntime } from '@collab/app-display-system/composition';

export const DISPLAY_PREF_STORAGE_KEY = 'collab:prefs';
export const DISPLAY_PREF_SEARCH_PARAM = 'displayPrefs';

export { sanitizeDisplayPrefs };

export function decodeDisplayPrefsSnapshot(value: string | null | undefined): DisplayPrefs | null {
  if (!value) return null;

  try {
    return sanitizeDisplayPrefs(JSON.parse(decodeURIComponent(value)) as Partial<DisplayPrefs>);
  } catch {
    try {
      return sanitizeDisplayPrefs(JSON.parse(value) as Partial<DisplayPrefs>);
    } catch {
      return null;
    }
  }
}

export function encodeDisplayPrefsSnapshot(prefs: Partial<DisplayPrefs>): string {
  return encodeURIComponent(JSON.stringify(sanitizeDisplayPrefs(prefs)));
}

export function readDisplayPrefsFromSearch(
  search = typeof window === 'undefined' ? '' : window.location.search,
): DisplayPrefs | null {
  if (!search) return null;
  return decodeDisplayPrefsSnapshot(new URLSearchParams(search).get(DISPLAY_PREF_SEARCH_PARAM));
}

export function readStoredDisplayPrefs(): DisplayPrefs {
  return getBrowserDisplayRuntime().getPreferences();
}

export function saveStoredDisplayPrefs(prefs: Partial<DisplayPrefs>): DisplayPrefs {
  return getBrowserDisplayRuntime().setPreferences(prefs);
}

export function applyDisplayPrefsToDocument(prefs = readStoredDisplayPrefs()) {
  getBrowserDisplayRuntime().applyPreferences(prefs);
}
