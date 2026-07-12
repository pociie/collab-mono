import type { DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import { DISPLAY_PREF_SEARCH_PARAM } from './append-display-preferences-to-url.js';

export interface DisplayPreferencesUrlDecoder {
  decode(value: string | null | undefined): DisplayPrefsSnapshot | null;
}

export function readDisplayPreferencesFromUrl(
  search: string,
  decoder: DisplayPreferencesUrlDecoder,
): DisplayPrefsSnapshot | null {
  if (!search) return null;
  return decoder.decode(new URLSearchParams(search).get(DISPLAY_PREF_SEARCH_PARAM));
}
