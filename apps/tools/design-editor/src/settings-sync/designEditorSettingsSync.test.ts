import { afterEach, describe, expect, it, vi } from 'vitest';
import { createToolSettingsSnapshot } from '@collab/app-tool-runtime';
import {
  currentDesignEditorLauncherOrigin,
  installDesignEditorSettingsBridge,
  postDesignEditorSettingsChanged,
} from './designEditorSettingsSync';

afterEach(() => {
  window.history.replaceState({}, '', '/');
  Object.defineProperty(window, 'opener', { configurable: true, value: null });
  vi.restoreAllMocks();
});

const snapshot = createToolSettingsSnapshot({
  toolId: 'design-editor',
  appId: 'agent-runtime-observer',
  launch: {},
});

describe('Design Editor settings bridge origin binding', () => {
  it('sends settings only to the exact launcher origin', () => {
    const postMessage = vi.fn();
    Object.defineProperty(window, 'opener', {
      configurable: true,
      value: { postMessage },
    });
    window.history.replaceState({}, '', '/?launcherOrigin=http%3A%2F%2F127.0.0.1%3A5173');

    expect(currentDesignEditorLauncherOrigin()).toBe('http://127.0.0.1:5173');
    postDesignEditorSettingsChanged(snapshot);
    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'settings.changed' }),
      'http://127.0.0.1:5173',
    );
  });

  it('ignores settings writes from a different origin or non-opener source', () => {
    const opener = { postMessage: vi.fn() };
    Object.defineProperty(window, 'opener', { configurable: true, value: opener });
    window.history.replaceState({}, '', '/?launcherOrigin=http%3A%2F%2F127.0.0.1%3A5173');
    const applySnapshot = vi.fn();
    const dispose = installDesignEditorSettingsBridge({
      getSnapshot: () => snapshot,
      applySnapshot,
    });

    window.dispatchEvent(
      new MessageEvent('message', {
        origin: 'https://attacker.example',
        source: opener as unknown as Window,
        data: {
          protocol: 'collab-tool-settings-bridge/v1',
          type: 'settings.write',
          snapshot,
        },
      }),
    );
    window.dispatchEvent(
      new MessageEvent('message', {
        origin: 'http://127.0.0.1:5173',
        source: window,
        data: {
          protocol: 'collab-tool-settings-bridge/v1',
          type: 'settings.write',
          snapshot,
        },
      }),
    );

    expect(applySnapshot).not.toHaveBeenCalled();
    dispose();
  });

  it('fails closed for malformed or same-origin launcher values', () => {
    window.history.replaceState({}, '', '/?launcherOrigin=javascript%3Aalert(1)');
    expect(currentDesignEditorLauncherOrigin()).toBeUndefined();
    window.history.replaceState(
      {},
      '',
      `/?launcherOrigin=${encodeURIComponent(window.location.origin)}`,
    );
    expect(currentDesignEditorLauncherOrigin()).toBeUndefined();
  });
});
