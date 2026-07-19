import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DisplaySystemPort } from '@collab/app-display-system/inbound';
import type { ToolBinding } from '../domain/tool-binding/index.js';
import type { ToolSettingsIdentity, ToolSettingsSnapshot } from '../domain/tool-settings/index.js';
import type { ToolDescriptor } from '../domain/tool/index.js';
import { createBrowserToolRuntime } from './browser-design-tooling.js';

const standaloneTool: ToolDescriptor = {
  id: 'agent-runtime-observer',
  label: 'Agent Runtime Observer',
  description: '관찰 도구',
  version: '1.0.0',
  author: 'Collab Runtime',
  service: 'tools/agent-runtime-observer',
  kind: 'runtime',
  accentToken: 'var(--agent-code)',
  keywords: [],
  launchBaseUrlFallback: 'http://127.0.0.1:5176',
  requiredInterfaces: [],
};

describe('browser design tooling runtime', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens a tool with tool settings and display preferences, then registers it as a display target', () => {
    const popup = {
      closed: false,
      postMessage: vi.fn(),
    };
    const open = vi.fn<(url: string, target?: string) => typeof popup>(() => popup);
    vi.stubGlobal('window', { open });
    const registeredTargets: string[] = [];
    const displayRuntime = createDisplayRuntimeStub(registeredTargets);
    const tooling = createBrowserToolRuntime({
      env: {},
      registry: {
        listTools: () => [standaloneTool],
        listSurfaces: () => [],
      },
      bindingStore: createMemoryBindingStore([{
        id: 'agent-runtime-observer--global',
        toolId: 'agent-runtime-observer',
        enabled: true,
      }]),
      settingsStore: createMemorySettingsStore(),
    });

    const session = tooling.openTool({
      toolId: 'agent-runtime-observer',
      displayRuntime,
    });

    expect(session?.toolId).toBe('agent-runtime-observer');
    expect(open).toHaveBeenCalledTimes(1);
    const openedUrl = new URL(String(open.mock.calls[0]?.[0]));
    expect(openedUrl.origin).toBe('http://127.0.0.1:5176');
    expect(openedUrl.searchParams.get('toolSettings')).toBeTruthy();
    expect(openedUrl.searchParams.get('displayPrefs')).toBeTruthy();
    expect(registeredTargets).toEqual([session?.id]);
  });
});

function createMemoryBindingStore(initial: ToolBinding[] = []) {
  let bindings = [...initial];
  return {
    listBindings: () => [...bindings],
    saveBinding(binding: ToolBinding) {
      bindings = [...bindings.filter(item => item.id !== binding.id), binding];
    },
    deleteBinding(input: { toolId: string; surfaceId?: string }) {
      bindings = bindings.filter(item => item.toolId !== input.toolId || item.surfaceId !== input.surfaceId);
    },
  };
}

function createMemorySettingsStore() {
  const settings = new Map<string, ToolSettingsSnapshot>();
  return {
    readSettings(identity: ToolSettingsIdentity) {
      return settings.get(`${identity.toolId}--${identity.surfaceId ?? 'global'}`) ?? null;
    },
    saveSettings(snapshot: ToolSettingsSnapshot) {
      settings.set(`${snapshot.toolId}--${snapshot.surfaceId ?? 'global'}`, snapshot);
    },
    clearSettings(identity: ToolSettingsIdentity) {
      settings.delete(`${identity.toolId}--${identity.surfaceId ?? 'global'}`);
    },
  };
}

function createDisplayRuntimeStub(registeredTargets: string[]): DisplaySystemPort {
  return {
    getPreferences: () => ({
      theme: 'dark',
      colorTheme: 'midnight',
      fontFamily: 'pretendard',
      fontScale: 'default',
      sidebarCollapsed: false,
    }),
    setPreferences: preferences => ({
      theme: preferences.theme ?? 'dark',
      colorTheme: preferences.colorTheme ?? 'midnight',
      fontFamily: preferences.fontFamily ?? 'pretendard',
      fontScale: preferences.fontScale ?? 'default',
      sidebarCollapsed: preferences.sidebarCollapsed ?? false,
    }),
    applyPreferences: () => ({
      theme: 'dark',
      colorTheme: 'midnight',
      fontFamily: 'pretendard',
      fontScale: 'default',
      sidebarCollapsed: false,
    }),
    savePreferences: () => ({
      theme: 'dark',
      colorTheme: 'midnight',
      fontFamily: 'pretendard',
      fontScale: 'default',
      sidebarCollapsed: false,
    }),
    subscribe: () => () => {},
    registerTarget(target) {
      registeredTargets.push(target.id);
      return () => {};
    },
    broadcastPreferences: vi.fn(),
    appendPreferencesToUrl(url) {
      const nextUrl = new URL(url.toString());
      nextUrl.searchParams.set('displayPrefs', 'encoded');
      return nextUrl.toString();
    },
    handleBridgeMessage: vi.fn(),
    startBridge: () => () => {},
  };
}
