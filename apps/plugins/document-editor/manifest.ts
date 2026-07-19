// Phase 4 도입 시 engine/plugin-manifest.ts + @collab/plugin-sdk로 이전 예정
export const documentEditorManifest = {
  id:              'document-editor',
  name:            'Document Editor',
  version:         '1.0.0',
  compatibleSlots: ['docs-board', 'doc-viewer'],
  requiredService: 'workspace',
  serviceInterface: {
    serviceId:  'workspace',
    views:      ['dashboard', 'workspace'],
    dataTypes:  ['WorkspaceDocument'],
    operations: ['markdownAuthoring', 'aiDraftGeneration', 'storageWrite'],
  },
  dependencies: ['document-viewer'] as string[],
  configSchema: {
    defaultPreview: {
      type: 'boolean' as const,
      default: true,
      label: '미리보기 표시',
    },
  },
} as const;
