import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

export const SUBAGENT_ROOT_LAYOUT: PanelLayoutDef = {
  direction: 'vertical',
  panels: [
    { id: 'agent-scope-telemetry', defaultSize: 38, minSize: 24, movable: true, resizable: true },
    { id: 'mission-graph-section', defaultSize: 62, minSize: 38, movable: true, resizable: true },
  ],
};

export const SUBAGENT_GRAPH_LAYOUT: PanelLayoutDef = {
  direction: 'horizontal',
  panels: [
    { id: 'mission-graph', defaultSize: 68, minSize: 42, movable: true, resizable: true },
    {
      id: 'agent-detail',
      defaultSize: 32,
      minSize: 24,
      movable: true,
      resizable: true,
      collapsible: true,
    },
  ],
};
