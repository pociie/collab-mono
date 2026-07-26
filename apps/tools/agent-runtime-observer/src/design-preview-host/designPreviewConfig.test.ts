import { describe, expect, it } from 'vitest';
import {
  createDesignPreviewHostConfig,
  DEFAULT_DESIGN_EDITOR_ORIGINS,
  originIsAllowed,
  parseDesignEditorOrigins,
  parseDesignPreviewHostMode,
} from './designPreviewConfig';

describe('design preview host config', () => {
  it('parses query and env preview host modes', () => {
    expect(parseDesignPreviewHostMode('1')).toBe('enabled');
    expect(parseDesignPreviewHostMode('true')).toBe('enabled');
    expect(parseDesignPreviewHostMode('0')).toBe('disabled');
    expect(parseDesignPreviewHostMode('false')).toBe('disabled');
    expect(parseDesignPreviewHostMode('dev-only')).toBe('dev-only');
    expect(parseDesignPreviewHostMode('unknown')).toBeNull();
  });

  it('lets query mode override env mode', () => {
    expect(
      createDesignPreviewHostConfig({
        queryDesignPreviewHost: '0',
        envDesignPreviewHost: 'enabled',
        isDev: true,
      }).enabled,
    ).toBe(false);

    expect(
      createDesignPreviewHostConfig({
        queryDesignPreviewHost: '1',
        envDesignPreviewHost: 'disabled',
        isDev: false,
      }).enabled,
    ).toBe(true);
  });

  it('enables dev-only mode only in development', () => {
    expect(
      createDesignPreviewHostConfig({
        envDesignPreviewHost: 'dev-only',
        isDev: true,
      }).enabled,
    ).toBe(true);

    expect(
      createDesignPreviewHostConfig({
        envDesignPreviewHost: 'dev-only',
        isDev: false,
      }).enabled,
    ).toBe(false);
  });

  it('normalizes allowed design editor origins', () => {
    expect(parseDesignEditorOrigins(null)).toEqual(DEFAULT_DESIGN_EDITOR_ORIGINS);
    expect(
      parseDesignEditorOrigins('http://127.0.0.1:5180/path, https://example.test/editor'),
    ).toEqual(['http://127.0.0.1:5180', 'https://example.test']);
  });

  it('checks origin allow-list including wildcard', () => {
    expect(originIsAllowed('http://127.0.0.1:5180', DEFAULT_DESIGN_EDITOR_ORIGINS)).toBe(true);
    expect(originIsAllowed('http://127.0.0.1:9999', DEFAULT_DESIGN_EDITOR_ORIGINS)).toBe(false);
    expect(originIsAllowed('http://127.0.0.1:9999', ['*'])).toBe(true);
  });
});
