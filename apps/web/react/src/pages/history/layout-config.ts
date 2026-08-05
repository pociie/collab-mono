import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

export const HISTORY_LAYOUT: PanelLayoutDef = {
  direction: 'horizontal',
  panels: [
    {
      id: 'history-search',
      defaultSize: 24,
      minSize: 16,
      movable: true,
      resizable: true,
      collapsible: true,
    },
    {
      id: 'history-hierarchy',
      defaultSize: 26,
      minSize: 18,
      movable: true,
      resizable: true,
      collapsible: true,
    },
    { id: 'history-document', defaultSize: 50, minSize: 32, movable: true, resizable: true },
  ],
};
