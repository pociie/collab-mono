import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

export const SHARE_LAYOUT: PanelLayoutDef = {
  direction: 'horizontal',
  panels: [
    {
      id: 'goal-rail',
      defaultSize: 20,
      minSize: 15,
      movable: true,
      resizable: true,
      collapsible: true,
    },
    { id: 'report-canvas', defaultSize: 55, minSize: 38, movable: true, resizable: true },
    {
      id: 'comment-rail',
      defaultSize: 25,
      minSize: 18,
      movable: true,
      resizable: true,
      collapsible: true,
    },
  ],
};
