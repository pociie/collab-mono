import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

export type WorkspaceLayoutMode = 'execution';

export const WORKSPACE_LAYOUTS: Record<WorkspaceLayoutMode, PanelLayoutDef> = {
  execution: {
    direction: 'horizontal',
    panels: [
      { id: 'orchestrator-chat', defaultSize: 60, minSize: 32, movable: true, resizable: true },
      {
        id: 'workflow-agent',
        defaultSize: 40,
        minSize: 25,
        movable: true,
        resizable: true,
        collapsible: true,
      },
    ],
  },
};
