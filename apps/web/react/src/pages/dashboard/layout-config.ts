import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

export const TOP_GRID_DEF: PanelLayoutDef = {
  direction: 'horizontal',
  panels: [
    {
      id: 'docs-board',
      defaultSize: 50,
      minSize: 25,
      movable: true,
      resizable: true,
      collapsible: false,
    },
    {
      id: 'doc-viewer',
      defaultSize: 50,
      minSize: 25,
      movable: true,
      resizable: true,
      collapsible: false,
    },
  ],
};

export const MISSION_BOARD_DEF: PanelLayoutDef = {
  direction: 'horizontal',
  panels: [
    {
      id: 'pool',
      defaultSize: 33.3,
      minSize: 18,
      movable: true,
      resizable: true,
      collapsible: false,
    },
    {
      id: 'mine',
      defaultSize: 33.3,
      minSize: 18,
      movable: true,
      resizable: true,
      collapsible: false,
    },
    {
      id: 'others',
      defaultSize: 33.4,
      minSize: 18,
      movable: true,
      resizable: true,
      collapsible: false,
    },
  ],
};

export const BOTTOM_GRID_DEF: PanelLayoutDef = {
  direction: 'horizontal',
  panels: [
    {
      id: 'workload',
      defaultSize: 55,
      minSize: 25,
      movable: true,
      resizable: true,
      collapsible: false,
    },
    {
      id: 'deadline',
      defaultSize: 45,
      minSize: 25,
      movable: true,
      resizable: true,
      collapsible: false,
    },
  ],
};

/** 섹션별 PanelLayoutDef 맵 — usePanelBoard 초기화에 사용 */
export const SECTION_DEFS = {
  top: TOP_GRID_DEF,
  missions: MISSION_BOARD_DEF,
  bottom: BOTTOM_GRID_DEF,
} as const;
