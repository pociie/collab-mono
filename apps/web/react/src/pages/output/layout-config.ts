import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

export const OUTPUT_LAYOUT: PanelLayoutDef = {
  direction: 'horizontal',
  panels: [
    { id: 'output-report-canvas', defaultSize: 76, minSize: 50, movable: true, resizable: true },
    {
      id: 'publication-settings',
      defaultSize: 24,
      minSize: 18,
      movable: true,
      resizable: true,
      collapsible: true,
    },
  ],
};

export const OUTPUT_REPORT_WIDTH = 780;
export const OUTPUT_TOOLBAR_HEIGHT = 58;
