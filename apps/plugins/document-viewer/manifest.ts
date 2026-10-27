// Phase 4 도입 시 engine/plugin-manifest.ts + @collab/plugin-sdk로 이전 예정
export const documentViewerManifest = {
  id: 'document-viewer',
  name: 'Document Viewer',
  version: '1.0.0',
  compatibleSlots: ['doc-viewer'],
  requiredService: 'workspace.rsc',
  serviceInterface: {
    serviceId: 'workspace.rsc',
    views: ['viewer'],
    dataTypes: ['WorkspaceDashboardOverviewView'],
    operations: [
      'candidateMarkerTransform',
      'missionCandidateRendering',
      'missionExtraction',
      'sourceNormalization',
    ],
  },
  dependencies: [] as string[],
  configSchema: {
    showCandidateBadge: {
      type: 'boolean' as const,
      default: true,
      label: '미션 후보 배지 표시',
    },
    highlightSource: {
      type: 'boolean' as const,
      default: true,
      label: '문서 출처 강조',
    },
    defaultZoom: {
      type: 'select' as const,
      default: '100',
      label: '기본 줌 수준',
      options: [
        { value: '75', label: '75%' },
        { value: '100', label: '100%' },
        { value: '125', label: '125%' },
      ],
    },
  },
} as const;
