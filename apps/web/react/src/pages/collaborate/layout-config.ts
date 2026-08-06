import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

export type SetupView = 'rooms' | 'create' | 'prep' | 'host';
export type LiveView = 'discussion' | 'allocation' | 'review' | 'docs';

export const COLLAB_SETUP_LAYOUTS: Record<SetupView, PanelLayoutDef> = {
  rooms: {
    direction: 'horizontal',
    panels: [
      { id: 'room-list', defaultSize: 42, minSize: 28, movable: true, resizable: true },
      { id: 'room-detail', defaultSize: 58, minSize: 38, movable: true, resizable: true },
    ],
  },
  create: {
    direction: 'horizontal',
    panels: [
      { id: 'room-form', defaultSize: 58, minSize: 38, movable: true, resizable: true },
      {
        id: 'active-docs',
        defaultSize: 42,
        minSize: 28,
        movable: true,
        resizable: true,
        collapsible: true,
      },
    ],
  },
  prep: {
    direction: 'horizontal',
    panels: [
      { id: 'active-docs', defaultSize: 46, minSize: 30, movable: true, resizable: true },
      { id: 'submitted-docs', defaultSize: 54, minSize: 34, movable: true, resizable: true },
    ],
  },
  host: {
    direction: 'horizontal',
    panels: [
      { id: 'team-readiness', defaultSize: 32, minSize: 22, movable: true, resizable: true },
      { id: 'meeting-materials', defaultSize: 40, minSize: 26, movable: true, resizable: true },
      {
        id: 'start-checklist',
        defaultSize: 28,
        minSize: 20,
        movable: true,
        resizable: true,
        collapsible: true,
      },
    ],
  },
};

export const COLLAB_LIVE_LAYOUTS: Record<LiveView, PanelLayoutDef> = {
  discussion: {
    direction: 'horizontal',
    panels: [
      { id: 'shared-document', defaultSize: 64, minSize: 40, movable: true, resizable: true },
      {
        id: 'discussion-rail',
        defaultSize: 36,
        minSize: 26,
        movable: true,
        resizable: true,
        collapsible: true,
      },
    ],
  },
  allocation: {
    direction: 'horizontal',
    panels: [
      { id: 'mission-kanban', defaultSize: 72, minSize: 48, movable: true, resizable: true },
      {
        id: 'assignment-detail',
        defaultSize: 28,
        minSize: 20,
        movable: true,
        resizable: true,
        collapsible: true,
      },
    ],
  },
  review: {
    direction: 'horizontal',
    panels: [
      { id: 'review-report', defaultSize: 70, minSize: 46, movable: true, resizable: true },
      {
        id: 'review-actions',
        defaultSize: 30,
        minSize: 22,
        movable: true,
        resizable: true,
        collapsible: true,
      },
    ],
  },
  docs: {
    direction: 'horizontal',
    panels: [
      { id: 'meeting-doc-list', defaultSize: 38, minSize: 26, movable: true, resizable: true },
      { id: 'meeting-doc-preview', defaultSize: 62, minSize: 40, movable: true, resizable: true },
    ],
  },
};

export const COLLAB_DISCUSSION_RAIL_LAYOUT: PanelLayoutDef = {
  direction: 'vertical',
  panels: [
    { id: 'meeting-chat', defaultSize: 52, minSize: 28, movable: true, resizable: true },
    { id: 'mission-pool', defaultSize: 48, minSize: 26, movable: true, resizable: true },
  ],
};
