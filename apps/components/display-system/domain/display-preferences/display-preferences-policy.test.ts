import { describe, expect, it } from 'vitest';
import { sanitizeDisplayPrefs } from './display-preferences-policy.js';

describe('sanitizeDisplayPrefs', () => {
  it('falls back to a valid color theme when the mode changes', () => {
    expect(sanitizeDisplayPrefs({
      theme: 'light',
      colorTheme: 'aurora',
    }).colorTheme).toBe('midnight');
  });

  it('preserves valid typography preferences', () => {
    expect(sanitizeDisplayPrefs({
      fontFamily: 'suit',
      fontScale: 'comfortable',
    })).toMatchObject({
      fontFamily: 'suit',
      fontScale: 'comfortable',
    });
  });
});
