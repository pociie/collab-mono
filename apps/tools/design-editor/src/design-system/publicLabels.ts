const COMPONENT_LABELS: Record<string, string> = {
  'module-priority-table': '모듈 우선순위 표',
  'runtime-static-correlation': '런타임/정적 상관관계',
  'selected-module-detail': '선택한 모듈 상세',
  'evidence-timeline': '근거 타임라인',
  'runtime-risk-overview': '런타임 위험 요약',
  'system-status-strip': '시스템 상태 표시줄',
};

const CATEGORY_LABELS: Record<string, string> = {
  'density-rhythm': '밀도',
  layout: '레이아웃',
  typography: '타이포그래피',
  spacing: '간격',
  size: '위치와 크기',
  color: '채우기',
  border: '선',
  state: '상태',
  chart: '데이터 시각화',
  'color-surface-state': '색상과 상태',
  'position-size': '위치와 크기',
  'auto-layout': '자동 레이아웃',
  fill: '채우기',
  stroke: '선',
  radius: '모서리',
  effects: '효과',
  'component-properties': '컴포넌트 속성',
  'variables-styles': '변수와 스타일',
  'data-visualization': '데이터 시각화',
};

const CONTROL_LABELS: Record<string, string> = {
  'module-table-density': '표 밀도',
  'module-table-min-width': '표 최소 너비',
  'module-table-cell-padding': '셀 안쪽 여백',
  'module-table-selected-row-tone': '선택 행 상태',
  '--module-table-min-width': '표 최소 너비',
  '--module-panel-surface': '패널 표면',
  '--module-panel-shadow': '패널 그림자',
  '--module-panel-offset-x': '가로 위치',
  '--module-panel-offset-y': '세로 위치',
  '--module-panel-rotation': '회전',
  'data-layer-order': '레이어 순서',
  '--module-table-row-height': '행 높이',
  '--module-table-cell-padding-x': '셀 안쪽 여백',
  '--module-table-header-font-size': '헤더 글자 크기',
  '--module-table-body-font-size': '본문 글자 크기',
  '--module-table-body-font-weight': '본문 글자 굵기',
  '--module-table-text-align': '텍스트 정렬',
  '--module-table-text-transform': '텍스트 표기',
  '--module-table-selected-row-bg': '선택 행 채우기',
  '--module-table-selected-row-hover-bg': '선택 행 hover 채우기',
  '--module-table-selected-row-border-color': '선택 행 선',
  '--module-table-selected-row-border-width': '선택 행 선 두께',
  '--module-table-selected-row-border-style': '선택 행 선 스타일',
  '--module-table-selected-row-dash': '선택 행 점선',
  '--module-table-selected-row-gap': '선택 행 간격',
  '--runtime-overview-height': '런타임 요약 높이',
  '--runtime-overview-gap': '런타임 요약 간격',
  '--runtime-overview-padding-y': '런타임 요약 세로 여백',
  '--runtime-overview-padding-x': '런타임 요약 가로 여백',
  '--runtime-overview-surface': '런타임 요약 표면',
  '--runtime-overview-border-color': '런타임 요약 선',
  '--runtime-overview-radius': '런타임 요약 모서리',
  '--runtime-overview-shadow': '런타임 요약 그림자',
  '--runtime-overview-opacity': '런타임 요약 투명도',
  '--runtime-overview-blend-mode': '런타임 요약 블렌드',
  '--runtime-overview-backdrop-blur': '런타임 요약 배경 흐림',
  '--runtime-card-value-font-size': '지표 값 크기',
  '--selected-detail-panel-height': '선택 상세 높이',
  '--selected-detail-panel-surface': '선택 상세 표면',
  '--selected-detail-panel-border-color': '선택 상세 선',
  '--selected-detail-panel-radius': '선택 상세 모서리',
  '--selected-detail-panel-shadow': '선택 상세 그림자',
  '--selected-detail-title-font-size': '선택 상세 제목 크기',
  '--selected-detail-decision-gap': '선택 상세 내용 간격',
  '--selected-detail-tab-gap': '선택 상세 탭 간격',
  '--selected-detail-fact-row-padding-y': '선택 상세 팩트 여백',
  '--selected-detail-fact-value-font-size': '선택 상세 팩트 크기',
  '--evidence-timeline-panel-height': '근거 타임라인 높이',
  '--evidence-timeline-panel-shadow': '근거 타임라인 그림자',
  '--evidence-list-border-color': '근거 목록 선',
  '--evidence-list-radius': '근거 목록 모서리',
  '--evidence-row-surface': '근거 행 표면',
  '--evidence-row-min-height': '근거 행 높이',
  '--evidence-row-padding-y': '근거 행 세로 여백',
  '--evidence-row-padding-x': '근거 행 가로 여백',
  '--evidence-row-source-width': '근거 출처 너비',
  '--evidence-row-marker-size': '근거 마커 크기',
  '--type-timeline-summary': '근거 요약 크기',
  '--correlation-panel-height': '상관관계 패널 높이',
  '--correlation-panel-gap': '상관관계 패널 간격',
  '--correlation-panel-surface': '상관관계 패널 표면',
  '--correlation-panel-border-color': '상관관계 패널 선',
  '--correlation-panel-radius': '상관관계 패널 모서리',
  '--correlation-panel-shadow': '상관관계 패널 그림자',
  '--correlation-chart-height': '상관관계 차트 높이',
  '--correlation-chart-grid-opacity': '상관관계 격자 투명도',
  '--correlation-chart-point-scale': '상관관계 점 크기',
  '--correlation-chart-tooltip-text-size': '상관관계 툴팁 크기',
  '--correlation-insight-card-padding-y': '상관관계 인사이트 세로 여백',
  '--correlation-insight-card-padding-x': '상관관계 인사이트 가로 여백',
  '--status-strip-min-height': '상태 표시줄 높이',
  '--status-strip-surface': '상태 표시줄 표면',
  '--status-strip-border-color': '상태 표시줄 선',
  '--status-strip-divider-color': '상태 구분선',
  '--status-strip-radius': '상태 표시줄 모서리',
  '--status-strip-shadow': '상태 표시줄 그림자',
  '--status-strip-item-min-width': '상태 항목 너비',
  '--status-strip-item-padding-y': '상태 항목 세로 여백',
  '--status-strip-item-padding-x': '상태 항목 가로 여백',
  '--status-strip-value-font-size': '상태 값 크기',
  '--status-progress-track-height': '상태 진행 막대 높이',
  '--status-alert-chip-group-gap': '상태 알림 간격',
};

export function publicComponentLabel(value?: string, fallback = '컴포넌트') {
  if (!value) return fallback;
  return COMPONENT_LABELS[value] ?? titleize(value);
}

export function publicCategoryLabel(value?: string, fallback = '디자인') {
  if (!value) return fallback;
  return CATEGORY_LABELS[value] ?? titleize(value);
}

export function publicControlLabel(value?: string, fallback = '컨트롤') {
  if (!value) return fallback;
  return CONTROL_LABELS[value] ?? titleize(value.replace(/^--/, ''));
}

export function publicTargetLabel({
  componentLabel,
  nodeId,
  targetLabel,
}: {
  componentLabel?: string;
  nodeId?: string;
  targetLabel?: string;
}) {
  if (targetLabel) return targetLabel;
  if (componentLabel) return componentLabel;
  return publicComponentLabel(nodeId);
}

function titleize(value: string) {
  return (
    value
      .replace(/['"\[\]=()]/g, ' ')
      .replace(/data component|data slot/gi, ' ')
      .replace(/[-_./]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, letter => letter.toUpperCase()) || '디자인 항목'
  );
}
