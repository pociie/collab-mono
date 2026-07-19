import { describe, expect, it } from 'vitest';
import type { ToolManifestBundle } from '../../../domain/tool-manifest/index.js';
import { createToolRegistryFromManifestBundle, validateToolManifestBundle } from './validate-tool-manifest.js';

const bundle: ToolManifestBundle = {
  schemaVersion: 'collab-tools/v1',
  tools: [
    {
      id: 'design-editor',
      label: '디자인 편집기',
      description: '실제 앱 미리보기에서 요소를 선택합니다.',
      version: '1.0.0',
      author: 'Collab Design',
      service: 'tools/design-editor',
      kind: 'design',
      accentToken: 'var(--agent-design)',
      keywords: ['design'],
      launchBaseUrlEnvKey: 'VITE_DESIGN_EDITOR_URL',
      serviceDependencies: [
        {
          id: 'chat-gateway-rsc',
          label: 'Chat Gateway RSC',
          service: 'apps/components/chat-gateway',
          required: false,
          capabilities: ['rsc'],
          urlEnvKey: 'VITE_CHAT_GATEWAY_RSC_URL',
          urlFallback: 'http://127.0.0.1:13001',
          rscPath: '/chat.rsc',
          devProcess: 'chat-rsc',
        },
      ],
      settings: {
        schemaVersion: 'collab-tool-settings-form/v1',
        sections: [
          {
            id: 'launch',
            label: '실행 설정',
            fields: [
              {
                id: 'toolBaseUrl',
                label: '도구 실행 URL',
                kind: 'url',
                required: true,
                mapsTo: 'launch.toolBaseUrl',
              },
            ],
          },
        ],
      },
      requiredInterfaces: ['design-preview-host', 'selectable-elements', 'preview-operation-apply'],
      optionalInterfaces: ['editable-design-model'],
    },
  ],
  surfaces: [
    {
      id: 'agent-runtime-observer',
      appId: 'agent-runtime-observer',
      label: 'Agent Runtime Observer',
      description: '관찰 도구',
      service: 'tools/agent-runtime-observer',
      urlEnvKey: 'VITE_AGENT_RUNTIME_OBSERVER_URL',
      providedServices: [
        {
          id: 'chat-gateway-rsc',
          label: 'Chat Gateway RSC',
          service: 'apps/components/chat-gateway',
          required: false,
          capabilities: ['rsc'],
          urlEnvKey: 'VITE_CHAT_GATEWAY_RSC_URL',
          urlFallback: 'http://127.0.0.1:13001',
          rscPath: '/chat.rsc',
          devProcess: 'chat-rsc',
        },
      ],
      providedInterfaces: ['design-preview-host', 'selectable-elements', 'preview-operation-apply', 'editable-design-model'],
    },
  ],
  bindings: {
    bindings: [
      {
        id: 'design-editor--agent-runtime-observer',
        toolId: 'design-editor',
        surfaceId: 'agent-runtime-observer',
        enabled: true,
      },
    ],
  },
};

describe('tool manifest validation', () => {
  it('converts declarative manifests into the registry read model', () => {
    const registry = createToolRegistryFromManifestBundle(bundle);

    expect(registry.diagnostics).toEqual([]);
    expect(registry.tools[0]).toEqual(expect.objectContaining({
      id: 'design-editor',
      settings: expect.objectContaining({
        sections: expect.arrayContaining([
          expect.objectContaining({ id: 'launch' }),
        ]),
      }),
      requiredInterfaces: expect.arrayContaining([
        expect.objectContaining({ capability: 'design-preview-host', required: true }),
      ]),
      serviceDependencies: expect.arrayContaining([
        expect.objectContaining({ id: 'chat-gateway-rsc', capabilities: ['rsc'] }),
      ]),
    }));
    expect(registry.surfaces[0]?.providedServices).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'chat-gateway-rsc', capabilities: ['rsc'] }),
    ]));
    expect(registry.surfaces[0]?.providedInterfaces.map(item => item.capability)).toEqual([
      'design-preview-host',
      'selectable-elements',
      'preview-operation-apply',
      'editable-design-model',
    ]);
  });

  it('reports unknown binding references', () => {
    const diagnostics = validateToolManifestBundle({
      ...bundle,
      bindings: {
        bindings: [
          {
            id: 'bad-binding',
            toolId: 'missing-tool',
            surfaceId: 'missing-surface',
            enabled: true,
          },
        ],
      },
    });

    expect(diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'bindings[0].toolId' }),
      expect.objectContaining({ path: 'bindings[0].surfaceId' }),
    ]));
  });

  it('reports invalid service dependency capabilities', () => {
    const diagnostics = validateToolManifestBundle({
      ...bundle,
      tools: [
        {
          ...bundle.tools[0]!,
          serviceDependencies: [
            {
              id: 'bad-service',
              label: 'Bad service',
              service: 'tools/bad-service',
              required: true,
              capabilities: ['bad-capability' as 'rsc'],
            },
          ],
        },
      ],
    });

    expect(diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'tools[0].serviceDependencies[0].capabilities[0]' }),
    ]));
  });

  it('reports invalid settings fields', () => {
    const diagnostics = validateToolManifestBundle({
      ...bundle,
      tools: [
        {
          ...bundle.tools[0]!,
          settings: {
            schemaVersion: 'collab-tool-settings-form/v1',
            sections: [
              {
                id: 'bad-section',
                label: '잘못된 설정',
                fields: [
                  {
                    id: 'bad-field',
                    label: '잘못된 필드',
                    kind: 'select',
                    mapsTo: 'unknown.path' as 'launch.toolBaseUrl',
                  },
                ],
              },
            ],
          },
        },
      ],
    });

    expect(diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'tools[0].settings.sections[0].fields[0].mapsTo' }),
      expect.objectContaining({ path: 'tools[0].settings.sections[0].fields[0].options' }),
    ]));
  });
});
