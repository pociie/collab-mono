import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  appendDesignEditorToolSessionBinding,
  currentDesignEditorToolSessionBinding,
  designEditorToolSessionHeaders,
} from './toolSessionBinding';

afterEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

describe('Design Editor tab-local session binding', () => {
  it('projects the non-secret selector into API headers and image URLs', () => {
    const binding = 'binding-abcdefghijklmnop';
    window.history.replaceState({}, '', `/?toolSessionBinding=${binding}&toolSettings=safe`);

    expect(currentDesignEditorToolSessionBinding()).toBe(binding);
    expect(window.location.search).toBe('?toolSettings=safe');
    expect(window.sessionStorage.getItem('collab.design-editor.tool-session-binding')).toBe(
      binding,
    );
    expect(designEditorToolSessionHeaders({ 'Content-Type': 'application/json' })).toEqual({
      'Content-Type': 'application/json',
      'x-collab-design-editor-session-binding': binding,
    });
    expect(appendDesignEditorToolSessionBinding('/api/design-assets?runId=run-a')).toBe(
      `/api/design-assets?runId=run-a&toolSessionBinding=${binding}`,
    );
  });

  it('does not project malformed or missing selectors', () => {
    window.sessionStorage.setItem(
      'collab.design-editor.tool-session-binding',
      'binding-stale-abcdefghijkl',
    );
    window.history.replaceState({}, '', '/?toolSessionBinding=short');
    expect(currentDesignEditorToolSessionBinding()).toBeUndefined();
    expect(window.sessionStorage.getItem('collab.design-editor.tool-session-binding')).toBeNull();
    expect(designEditorToolSessionHeaders()).toEqual({});
    expect(appendDesignEditorToolSessionBinding('/api/design-assets')).toBe('/api/design-assets');
  });

  it('keeps the selector across reloads in the same tab without restoring it to the URL', () => {
    const binding = 'binding-reload-abcdefghijkl';
    window.history.replaceState({}, '', `/?toolSessionBinding=${binding}`);
    expect(currentDesignEditorToolSessionBinding()).toBe(binding);

    window.history.replaceState({}, '', '/?toolSettings=safe');
    expect(currentDesignEditorToolSessionBinding()).toBe(binding);
    expect(window.location.search).toBe('?toolSettings=safe');
  });
});
