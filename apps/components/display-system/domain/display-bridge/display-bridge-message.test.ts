import { describe, expect, it } from 'vitest';
import {
  createDisplayPreferencesRequestMessage,
  createDisplayPreferencesResponseMessage,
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

  it('creates request and response messages with the shared channel contract', () => {
    const request = createDisplayPreferencesRequestMessage('request-1');
    const response = createDisplayPreferencesResponseMessage('request-1', {
      fontScale: 'comfortable',
      fontFamily: 'system',
    });

    expect(isDisplayBridgeMessage(request)).toBe(true);
    expect(request).toMatchObject({
      type: 'display.preferences.request',
      requestId: 'request-1',
    });
    expect(isDisplayBridgeMessage(response)).toBe(true);
    expect(response).toMatchObject({
      type: 'display.preferences.response',
      requestId: 'request-1',
      preferences: {
        fontScale: 'comfortable',
        fontFamily: 'system',
      },
    });
  });

  it('rejects malformed bridge messages', () => {
    expect(isDisplayBridgeMessage({
      channel: 'collab.display-system',
      version: 1,
      type: 'display.preferences.request',
    })).toBe(false);
    expect(isDisplayBridgeMessage({
      channel: 'collab.display-system',
      version: 1,
      type: 'display.preferences.response',
      requestId: 'request-1',
    })).toBe(false);
    expect(isDisplayBridgeMessage({
      channel: 'collab.display-system',
      version: 1,
      type: 'display.preferences.changed',
    })).toBe(false);
  });
});
