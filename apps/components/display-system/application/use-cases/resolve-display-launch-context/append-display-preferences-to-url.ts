import type { DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';

export const DISPLAY_PREF_SEARCH_PARAM = 'displayPrefs';

export interface DisplayPreferencesUrlCodec {
  encode(preferences: Partial<DisplayPrefsSnapshot>): string;
}

export function appendDisplayPreferencesToUrl(
  input: URL | string,
  preferences: Partial<DisplayPrefsSnapshot>,
  codec: DisplayPreferencesUrlCodec,
): string {
  const url = typeof input === 'string' ? new URL(input) : input;
  url.searchParams.set(DISPLAY_PREF_SEARCH_PARAM, codec.encode(preferences));
  return url.toString();
}
