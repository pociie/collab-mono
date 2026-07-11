import { describe, expect, it } from 'vitest';
import {
  createDisplayPreferencesChangedMessage,
  isDisplayBridgeMessage,
} from './display-bridge-message.js';

describe('display bridge message', () => {
  it('accepts sanitized display preference messages', () => {
    const message = createDisplayPreferencesChangedMessage({
      theme: 'light',
      colorTheme: 'aurora',
    });

    expect(isDisplayBridgeMessage(message)).toBe(true);
    expect(message.type).toBe('display.preferences.changed');
    if (message.type === 'display.preferences.changed') {
      expect(message.preferences.colorTheme).toBe('midnight');
    }
  });

  it('rejects unrelated messages', () => {
    expect(isDisplayBridgeMessage({ channel: 'other', version: 1 })).toBe(false);
  });
});
