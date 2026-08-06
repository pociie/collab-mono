import { describe, expect, it } from 'vitest';
import {
  buildElementMoveOperation,
  buildElementResizeOperations,
  type EditElementOperationTarget,
} from './editElementOperations';
import type { PreviewLayoutContext } from './previewMessages';

describe('edit element operations', () => {
  it('labels transform movement as visual-offset-preview inside flex parents', () => {
    const operation = buildElementMoveOperation(
      targetWithLayout({
        parentDisplay: 'flex',
        targetDisplay: 'block',
      }),
      { x: 24, y: 8 },
    );

    expect(operation).toMatchObject({
      kind: 'inline-style',
      property: 'transform',
      value: 'translate(24px, 8px)',
      editMetadata: {
        strategy: 'visual-offset-preview',
        layoutContext: {
          parentDisplay: 'flex',
          targetDisplay: 'block',
        },
      },
    });
  });

  it('uses grid-placement strategy for grid move and resize candidates', () => {
    const target = targetWithLayout({
      parentDisplay: 'grid',
      targetDisplay: 'block',
    });
    const moveOperation = buildElementMoveOperation(target, { x: 12, y: 16 });
    const resizeOperations = buildElementResizeOperations(target, { width: 320, height: 180 });

    expect(moveOperation.editMetadata?.strategy).toBe('visual-offset-preview');
    expect(resizeOperations).toHaveLength(2);
    expect(
      resizeOperations.every(operation => operation.editMetadata?.strategy === 'grid-placement'),
    ).toBe(true);
  });

  it('keeps table targets preview-only so source mapping stays approval-gated', () => {
    const target = targetWithLayout({
      parentDisplay: 'table-row',
      targetDisplay: 'table-cell',
    });
    const moveOperation = buildElementMoveOperation(target, { x: 10, y: 4 });
    const resizeOperations = buildElementResizeOperations(target, { width: 200, height: 48 });

    expect(moveOperation.editMetadata?.strategy).toBe('visual-offset-preview');
    expect(
      resizeOperations.every(operation => operation.editMetadata?.strategy === 'preview-only'),
    ).toBe(true);
  });
});

function targetWithLayout({
  parentDisplay,
  targetDisplay,
}: {
  parentDisplay: string;
  targetDisplay: string;
}): EditElementOperationTarget {
  return {
    nodeId: 'runtime-risk-overview',
    selector: "[data-component='runtime-risk-overview']",
    label: 'Runtime risk overview',
    layoutContext: layoutContext(parentDisplay, targetDisplay),
  };
}

function layoutContext(parentDisplay: string, targetDisplay: string): PreviewLayoutContext {
  return {
    selector: "[data-component='runtime-risk-overview']",
    target: {
      display: targetDisplay,
      position: 'static',
      width: 280,
      height: 160,
    },
    parent: {
      display: parentDisplay,
      position: 'static',
    },
    siblings: [],
  };
}
