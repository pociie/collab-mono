// Phase 4 도입 시 engine/plugin-manifest.ts + @collab/plugin-sdk로 이전 예정
export const designEditorManifest = {
  id:              'design-editor',
  name:            'Design Editor',
  version:         '1.0.0',
  compatibleSlots: ['design-mockup'],
  requiredService: 'report.rsc',
  serviceInterface: {
    serviceId:  'report.rsc',
    views:      ['share'],
    dataTypes:  ['ReportShareView', 'DesignOptionView'],
    operations: ['grapesjsDataMapping', 'designStateEnrichment', 'commentAnchorBinding'],
  },
  dependencies: ['report-viewer'] as string[], // report-viewer 없이는 동작 불가 (AD-23)
  configSchema: {
    autoSave: {
      type: 'boolean' as const,
      default: true,
      label: '자동 저장',
    },
    gridVisible: {
      type: 'boolean' as const,
      default: false,
      label: '그리드 표시',
    },
  },
} as const;
