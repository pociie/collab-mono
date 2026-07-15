import { describe, expect, it } from 'vitest';
import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import { createToolSettingsSnapshot, decodeToolSettingsSnapshot, encodeToolSettingsSnapshot } from '../../../domain/tool-settings/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';
import type { RuntimeEnvPort } from '../../ports/outbound/runtime-env-port.js';
import type { ToolRegistryPort } from '../../ports/outbound/tool-registry-port.js';
import { listToolCatalog } from './list-tool-catalog.js';
import { resolveToolLaunch } from '../resolve-tool-launch/resolve-tool-launch.js';

const tool: ToolDescriptor = {
  id: 'design-editor',
  label: '디자인 편집기',
  description: '실제 앱 미리보기에서 요소를 선택합니다.',
  version: '1.0.0',
  author: 'Collab Design',
  service: 'tools/design-editor',
  kind: 'design',
  accentToken: 'var(--agent-design)',
  keywords: [],
  launchBaseUrlEnvKey: 'VITE_DESIGN_EDITOR_URL',
  requiredInterfaces: [
    { id: 'design-preview-host', label: 'Live preview host', capability: 'design-preview-host', required: true },
    { id: 'selectable-elements', label: '요소 선택', capability: 'selectable-elements', required: true },
    { id: 'preview-operation-apply', label: '미리보기 변경 적용', capability: 'preview-operation-apply', required: true },
  ],
};

const surface: ToolSurfaceDescriptor = {
  id: 'agent-runtime-observer',
  appId: 'agent-runtime-observer',
  label: 'Agent Runtime Observer',
  description: '관찰 도구',
  service: 'tools/agent-runtime-observer',
  urlEnvKey: 'VITE_AGENT_RUNTIME_OBSERVER_URL',
  providedInterfaces: [
    { id: 'preview', label: 'Live preview host', capability: 'design-preview-host' },
    { id: 'selection', label: '요소 선택', capability: 'selectable-elements' },
    { id: 'apply', label: '미리보기 변경 적용', capability: 'preview-operation-apply' },
  ],
};

const registry: ToolRegistryPort = {
  listTools: () => [tool],
  listSurfaces: () => [surface],
};

function env(values: Record<string, string> = {}): RuntimeEnvPort {
  return {
    get: name => values[name],
  };
}

describe('design tooling catalog', () => {
  it('lists compatible surfaces without creating a default app pairing', () => {
    const catalog = listToolCatalog(registry, env());

    expect(catalog).toHaveLength(1);
    expect(catalog[0]?.tool.id).toBe('design-editor');
    expect(catalog[0]?.compatibleSurfaces.map(surface => surface.id)).toEqual(['agent-runtime-observer']);
    expect(catalog[0]?.selectedSurfaceId).toBeUndefined();
    expect(catalog[0]?.launch).toBeUndefined();
    expect(catalog[0]?.serviceReadiness).toEqual([]);
    expect(catalog[0]?.readiness.map(item => item.status)).toEqual([
      'needs-configuration',
      'needs-configuration',
      'needs-configuration',
    ]);
  });

  it('creates a launch URL only after a surface is selected', () => {
    const launch = resolveToolLaunch(tool, surface, env({
      VITE_DESIGN_EDITOR_URL: 'http://127.0.0.1:5180',
      VITE_AGENT_RUNTIME_OBSERVER_URL: 'http://127.0.0.1:5176',
      VITE_WORKSPACE_ROOT: '/repo',
    }));

    expect(launch.url).toBe('http://127.0.0.1:5180/?previewUrl=http%3A%2F%2F127.0.0.1%3A5176&previewAppId=agent-runtime-observer&workspaceRoot=%2Frepo');
    expect(launch.requiredInterfaces.every(item => item.status === 'ready')).toBe(true);
  });

  it('does not silently use localhost defaults when launch URLs are not configured', () => {
    const launch = resolveToolLaunch(tool, surface, env());

    expect(launch.url).toBeUndefined();
    expect(launch.requiredInterfaces).toEqual(expect.arrayContaining([
      expect.objectContaining({
        interfaceId: 'design-editor-launch-url',
        status: 'needs-configuration',
      }),
      expect.objectContaining({
        interfaceId: 'agent-runtime-observer-surface-url',
        status: 'needs-configuration',
      }),
    ]));
  });

  it('uses preset settings overrides before env values', () => {
    const launch = resolveToolLaunch(tool, surface, env(), createToolSettingsSnapshot({
      toolId: tool.id,
      surfaceId: surface.id,
      launch: {
        toolBaseUrl: 'http://127.0.0.1:5180',
        previewUrl: 'http://127.0.0.1:5176',
        workspaceRoot: '/repo-from-preset',
        diagnostics: true,
      },
      now: new Date('2026-07-11T00:00:00.000Z'),
    }));

    expect(launch.url).toBe('http://127.0.0.1:5180/?previewUrl=http%3A%2F%2F127.0.0.1%3A5176&previewAppId=agent-runtime-observer&workspaceRoot=%2Frepo-from-preset&diagnostics=1');
    expect(launch.requiredInterfaces.every(item => item.status === 'ready')).toBe(true);
  });

  it('keeps service config snapshots backward compatible', () => {
    const oldSnapshot = createToolSettingsSnapshot({
      toolId: tool.id,
      surfaceId: surface.id,
      now: new Date('2026-07-11T00:00:00.000Z'),
    });

    const decodedOldSnapshot = decodeToolSettingsSnapshot(encodeToolSettingsSnapshot(oldSnapshot));

    expect(decodedOldSnapshot?.services).toBeUndefined();

    const snapshot = createToolSettingsSnapshot({
      toolId: 'agent-runtime-observer',
      services: {
        'chat-gateway-rsc': {
          serviceId: 'chat-gateway-rsc',
          enabled: true,
          baseUrl: 'http://127.0.0.1:13001',
          rscEndpoint: 'http://127.0.0.1:13001/chat.rsc',
          diagnostics: true,
        },
      },
      now: new Date('2026-07-11T00:00:00.000Z'),
    });

    const decodedSnapshot = decodeToolSettingsSnapshot(encodeToolSettingsSnapshot(snapshot));

    expect(decodedSnapshot?.services?.['chat-gateway-rsc']).toEqual(expect.objectContaining({
      serviceId: 'chat-gateway-rsc',
      enabled: true,
      baseUrl: 'http://127.0.0.1:13001',
      rscEndpoint: 'http://127.0.0.1:13001/chat.rsc',
      diagnostics: true,
    }));
  });
});
