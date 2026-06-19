/**
 * Collab.AI — Workspace 레이아웃 variant 정의
 *
 * 출처: workspace/Collab/app.jsx TWEAKS_DEFAULTS + workspace.jsx
 */

export interface WorkspaceVariant {
  readonly id: string;
  readonly label: string;
  /** 이 variant 에서 사용하는 콘텐츠 슬롯 목록 */
  readonly slots: readonly string[];
}

export const WORKSPACE_VARIANTS = {
  default: {
    id:     'default',
    label:  '60/40',
    slots:  ['primary', 'secondary'],
  },
  focus: {
    id:     'focus',
    label:  'Focus',
    slots:  ['primary'],
  },
  'three-up': {
    id:     'three-up',
    label:  '3-up',
    slots:  ['primary', 'secondary', 'tertiary'],
  },
} as const satisfies Record<string, WorkspaceVariant>;

export type WorkspaceVariantId = keyof typeof WORKSPACE_VARIANTS;

export const DEFAULT_WORKSPACE_VARIANT: WorkspaceVariantId = 'default';

export const WORKSPACE_VARIANT_LIST = Object.values(
  WORKSPACE_VARIANTS,
) as WorkspaceVariant[];
