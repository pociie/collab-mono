import type { DisplayPrefsSnapshot } from '../display-preferences/index.js';
import { sanitizeDisplayPrefs } from '../display-preferences/index.js';

export const DISPLAY_BRIDGE_CHANNEL = 'collab.display-system';
export const DISPLAY_BRIDGE_VERSION = 1;

export type DisplayBridgeMessage =
  | {
      channel: typeof DISPLAY_BRIDGE_CHANNEL;
      version: typeof DISPLAY_BRIDGE_VERSION;
      type: 'display.preferences.request';
      requestId: string;
    }
  | {
      channel: typeof DISPLAY_BRIDGE_CHANNEL;
      version: typeof DISPLAY_BRIDGE_VERSION;
      type: 'display.preferences.response';
      requestId: string;
      preferences: DisplayPrefsSnapshot;
    }
  | {
      channel: typeof DISPLAY_BRIDGE_CHANNEL;
      version: typeof DISPLAY_BRIDGE_VERSION;
      type: 'display.preferences.changed';
      preferences: DisplayPrefsSnapshot;
    };

export function createDisplayPreferencesRequestMessage(requestId: string): DisplayBridgeMessage {
  return {
    channel: DISPLAY_BRIDGE_CHANNEL,
    version: DISPLAY_BRIDGE_VERSION,
    type: 'display.preferences.request',
    requestId,
  };
}

export function createDisplayPreferencesResponseMessage(
  requestId: string,
  preferences: Partial<DisplayPrefsSnapshot>,
): DisplayBridgeMessage {
  return {
    channel: DISPLAY_BRIDGE_CHANNEL,
    version: DISPLAY_BRIDGE_VERSION,
    type: 'display.preferences.response',
    requestId,
    preferences: sanitizeDisplayPrefs(preferences),
  };
}

export function createDisplayPreferencesChangedMessage(
  preferences: Partial<DisplayPrefsSnapshot>,
): DisplayBridgeMessage {
  return {
    channel: DISPLAY_BRIDGE_CHANNEL,
    version: DISPLAY_BRIDGE_VERSION,
    type: 'display.preferences.changed',
    preferences: sanitizeDisplayPrefs(preferences),
  };
}

export function isDisplayBridgeMessage(value: unknown): value is DisplayBridgeMessage {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<DisplayBridgeMessage>;
  if (candidate.channel !== DISPLAY_BRIDGE_CHANNEL || candidate.version !== DISPLAY_BRIDGE_VERSION) {
    return false;
  }
  if (candidate.type === 'display.preferences.request') {
    return typeof candidate.requestId === 'string';
  }
  if (candidate.type === 'display.preferences.response') {
    return typeof candidate.requestId === 'string' && !!candidate.preferences;
  }
  if (candidate.type === 'display.preferences.changed') {
    return !!candidate.preferences;
  }
  return false;
}
