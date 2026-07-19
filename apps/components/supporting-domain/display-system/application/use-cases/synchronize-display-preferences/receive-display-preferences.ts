import type { DisplayBridgeMessage } from '../../../domain/display-bridge/index.js';
import { sanitizeDisplayPrefs, type DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';

export function receiveDisplayPreferences(message: DisplayBridgeMessage): DisplayPrefsSnapshot | null {
  if (message.type !== 'display.preferences.changed' && message.type !== 'display.preferences.response') {
    return null;
  }
  return sanitizeDisplayPrefs(message.preferences);
}
