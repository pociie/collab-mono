// Phase 4 도입 시 engine/plugin-manifest.ts + @collab/plugin-sdk로 이전 예정
export const reportViewerManifest = {
  id:              'report-viewer',
  name:            'Report Viewer',
  version:         '1.0.0',
  compatibleSlots: ['report-content'],
  requiredService: 'report.rsc',
  serviceInterface: {
    serviceId:  'report.rsc',
    views:      ['share'],
    dataTypes:  ['ReportShareView'],
    operations: ['commentAnchorInjection', 'reviewerStatusEnrichment', 'traceEvidenceMerge'],
  },
  dependencies: [] as string[],
  configSchema: {
    defaultZoom: {
      type: 'number' as const,
      default: 1.0,
      label: '기본 줌 배율',
      min: 0.35,
      max: 1.6,
    },
    showCommentPanel: {
      type: 'boolean' as const,
      default: true,
      label: '코멘트 패널 표시',
    },
    reviewerAvatars: {
      type: 'boolean' as const,
      default: true,
      label: '리뷰어 아바타 표시',
    },
  },
} as const;
