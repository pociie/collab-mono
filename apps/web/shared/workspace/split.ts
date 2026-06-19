/**
 * Collab.AI — WorkspaceSplit 레이아웃 계약
 *
 * 기존 workspace.ts 의 variant 정의에 더해
 * 각 variant 의 패널 구성(초기 크기, 슬롯 이름)을 정의합니다.
 * 프레임워크 구현체는 이 계약을 읽어 PanelLayout 을 조립합니다.
 */

import type { PanelDef, PanelLayoutDef } from './panel-layout';

export type WorkspaceVariantId = 'default' | 'focus' | 'three-up';

export interface WorkspaceSplitVariant {
  id: WorkspaceVariantId;
  label: string;
  layout: PanelLayoutDef;
}

export const WORKSPACE_SPLIT_VARIANTS: Record<WorkspaceVariantId, WorkspaceSplitVariant> = {
  'default': {
    id: 'default',
    label: '60/40',
    layout: {
      direction: 'horizontal',
      panels: [
        { id: 'primary',   defaultSize: 60, minSize: 20, maxSize: 80 },
        { id: 'secondary', defaultSize: 40, minSize: 20, maxSize: 80 },
      ] as readonly PanelDef[],
    },
  },
  'focus': {
    id: 'focus',
    label: 'Focus',
    layout: {
      direction: 'horizontal',
      panels: [
        { id: 'primary', defaultSize: 100, minSize: 100, maxSize: 100 },
      ] as readonly PanelDef[],
    },
  },
  'three-up': {
    id: 'three-up',
    label: '3-up',
    layout: {
      direction: 'horizontal',
      panels: [
        { id: 'primary',   defaultSize: 34, minSize: 15, maxSize: 70 },
        { id: 'secondary', defaultSize: 33, minSize: 15, maxSize: 70 },
        { id: 'tertiary',  defaultSize: 33, minSize: 15, maxSize: 70 },
      ] as readonly PanelDef[],
    },
  },
} as const;

export const DEFAULT_WORKSPACE_VARIANT: WorkspaceVariantId = 'default';
