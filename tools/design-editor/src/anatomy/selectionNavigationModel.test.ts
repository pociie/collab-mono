import { describe, expect, it } from 'vitest';
import { anatomyGraphForNode, targetById } from './modulePriorityAnatomy';
import { selectionNavigationForTarget } from './selectionNavigationModel';

describe('selectionNavigationForTarget', () => {
  it('derives public parent and sibling targets for a selected text element', () => {
    const graph = anatomyGraphForNode('system-status-strip');
    const valueTarget = targetById(graph, 'system-status-strip/value');

    const navigation = selectionNavigationForTarget(graph, valueTarget);

    expect(navigation?.parent).toMatchObject({
      id: 'system-status-strip/item',
      label: 'Status Item',
      kind: 'cell',
    });
    expect(navigation?.previousSibling).toMatchObject({
      id: 'system-status-strip/label',
      label: 'Status Label',
      kind: 'text',
    });
    expect(navigation?.nextSibling).toMatchObject({
      id: 'system-status-strip/helper',
      label: 'Status Helper',
      kind: 'text',
    });
    expect(navigation?.firstChild).toBeUndefined();
  });

  it('derives child navigation from a parent cell back into editable text targets', () => {
    const graph = anatomyGraphForNode('system-status-strip');
    const itemTarget = targetById(graph, 'system-status-strip/item');

    const navigation = selectionNavigationForTarget(graph, itemTarget);

    expect(navigation?.firstChild).toMatchObject({
      id: 'system-status-strip/label',
      label: 'Status Label',
      kind: 'text',
    });
  });

  it('derives a first child target for component-level selection', () => {
    const graph = anatomyGraphForNode('runtime-static-correlation');
    const rootTarget = targetById(graph, 'runtime-static-correlation/root');

    const navigation = selectionNavigationForTarget(graph, rootTarget);

    expect(navigation?.firstChild).toMatchObject({
      id: 'runtime-static-correlation/chart',
      label: 'Chart Viewport',
      kind: 'chart',
    });
    expect(navigation?.parent).toBeUndefined();
  });
});
