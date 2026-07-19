import { sanitizeDisplayPrefs, type DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import type { DisplayPreferencesUrlCodec } from '../../../application/use-cases/resolve-display-launch-context/append-display-preferences-to-url.js';
import type { DisplayPreferencesUrlDecoder } from '../../../application/use-cases/resolve-display-launch-context/read-display-preferences-from-url.js';

export function createUrlDisplayPreferencesCodec(): DisplayPreferencesUrlCodec & DisplayPreferencesUrlDecoder {
  return {
    encode(preferences: Partial<DisplayPrefsSnapshot>) {
      return encodeURIComponent(JSON.stringify(sanitizeDisplayPrefs(preferences)));
    },
    decode(value: string | null | undefined) {
      if (!value) return null;

      try {
        return sanitizeDisplayPrefs(JSON.parse(decodeURIComponent(value)) as Partial<DisplayPrefsSnapshot>);
      } catch {
        try {
          return sanitizeDisplayPrefs(JSON.parse(value) as Partial<DisplayPrefsSnapshot>);
        } catch {
          return null;
        }
      }
    },
  };
}
