import type { DesignPropertySection } from './designPropertyTypes';

export const FIGMA_PROPERTY_SECTION_ORDER: DesignPropertySection[] = [
  'position-size',
  'auto-layout',
  'typography',
  'fill',
  'stroke',
  'radius',
  'effects',
  'variables-styles',
  'component-properties',
  'interaction-state',
];

export const FIGMA_PROPERTY_SECTION_LABELS: Record<DesignPropertySection, string> = {
  'position-size': '위치와 크기',
  'auto-layout': '자동 레이아웃',
  typography: '타이포그래피',
  fill: '채우기',
  stroke: '선',
  radius: '모서리',
  effects: '효과',
  'variables-styles': '변수와 스타일',
  'component-properties': '컴포넌트 속성',
  'interaction-state': '상호작용 상태',
};

export function sectionLabel(section: DesignPropertySection) {
  return FIGMA_PROPERTY_SECTION_LABELS[section];
}
