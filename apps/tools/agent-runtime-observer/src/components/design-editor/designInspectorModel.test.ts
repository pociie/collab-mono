import { describe, expect, it } from 'vitest';
import { AGENT_RUNTIME_OBSERVER_EDITABLE_NODES } from '../../contracts/editableDesignModel';
import {
  createDesignOverlayTargets,
  summarizeEditableNodeForInspector,
} from './designInspectorModel';

describe('design inspector model', () => {
  it('summarizes selected editable nodes into stable inspector tabs and metrics', () => {
    const summary = summarizeEditableNodeForInspector(AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[0]);

    expect(summary).toMatchObject({
      nodeId: 'module-priority-table',
      label: 'Module Priority Table',
      group: 'module-priority',
      selector: "[data-component='module-priority-table']",
      supportedTabs: ['overview', 'properties', 'source', 'validation'],
    });
    expect(summary.metrics).toEqual([
      { label: 'Properties', value: 4 },
      { label: 'Files', value: 2 },
      { label: 'Write scopes', value: 2 },
      { label: 'Validation gates', value: 2 },
    ]);
  });

  it('groups editable properties by kind for inspector rendering', () => {
    const summary = summarizeEditableNodeForInspector(AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[3]);

    expect(summary.propertyGroups.map(group => group.kind)).toEqual(['density', 'token', 'layout']);
    expect(
      summary.propertyGroups.flatMap(group => group.properties.map(property => property.id)),
    ).toEqual([
      'evidence-timeline-row-density',
      'evidence-timeline-summary-rhythm',
      'evidence-timeline-marker-size',
      'evidence-timeline-source-width',
    ]);
  });

  it('deduplicates editable property selectors for subpart overlay targets', () => {
    const targets = createDesignOverlayTargets(AGENT_RUNTIME_OBSERVER_EDITABLE_NODES[0]);

    expect(targets).toEqual([
      {
        id: 'module-table-density+module-table-min-width+module-table-cell-padding',
        label: 'Table density + Table minimum width + Cell horizontal padding',
        kind: 'density',
        selector: "[data-component='module-table-grid']",
      },
      {
        id: 'module-table-selected-row-tone',
        label: 'Selected row tone',
        kind: 'state',
        selector: "[data-component='module-table-row'][data-selected='true']",
      },
    ]);
  });
});
