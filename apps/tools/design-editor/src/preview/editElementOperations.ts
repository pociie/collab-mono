import type { PreviewLayoutContext, PreviewOperation } from './previewMessages';

export type EditElementOperationTarget = {
  nodeId: string;
  selector?: string;
  label: string;
  layoutContext?: PreviewLayoutContext;
};

export type EditMoveStrategy = NonNullable<PreviewOperation['editMetadata']>['strategy'];

export type EditElementMove = {
  x: number;
  y: number;
};

export type EditElementSize = {
  width?: number;
  height?: number;
};

export type EditElementReplacement = {
  value: string;
};

export function buildElementMoveOperation(
  target: EditElementOperationTarget,
  move: EditElementMove,
): PreviewOperation {
  return {
    id: `edit-move-${safeOperationSuffix(target.label)}`,
    kind: 'inline-style',
    nodeId: target.nodeId,
    selector: target.selector,
    property: 'transform',
    value: `translate(${Math.round(move.x)}px, ${Math.round(move.y)}px)`,
    editMetadata: editMetadataForTarget(target, selectMoveStrategy(target.layoutContext)),
  };
}

export function buildElementResizeOperations(
  target: EditElementOperationTarget,
  size: EditElementSize,
): PreviewOperation[] {
  const operations: PreviewOperation[] = [];
  if (typeof size.width === 'number') {
    operations.push({
      id: `edit-resize-width-${safeOperationSuffix(target.label)}`,
      kind: 'inline-style',
      nodeId: target.nodeId,
      selector: target.selector,
      property: 'width',
      value: `${Math.round(size.width)}px`,
      editMetadata: editMetadataForTarget(target, selectResizeStrategy(target.layoutContext)),
    });
  }
  if (typeof size.height === 'number') {
    operations.push({
      id: `edit-resize-height-${safeOperationSuffix(target.label)}`,
      kind: 'inline-style',
      nodeId: target.nodeId,
      selector: target.selector,
      property: 'height',
      value: `${Math.round(size.height)}px`,
      editMetadata: editMetadataForTarget(target, selectResizeStrategy(target.layoutContext)),
    });
  }
  return operations;
}

export function buildElementHideOperation(target: EditElementOperationTarget): PreviewOperation {
  return {
    id: `edit-hide-${safeOperationSuffix(target.label)}`,
    kind: 'inline-style',
    nodeId: target.nodeId,
    selector: target.selector,
    property: 'display',
    value: 'none',
    editMetadata: editMetadataForTarget(target, 'display-none'),
  };
}

export function buildElementDeleteProposalOperation(
  target: EditElementOperationTarget,
): PreviewOperation {
  return {
    id: `edit-delete-proposal-${safeOperationSuffix(target.label)}`,
    kind: 'attribute-toggle',
    nodeId: target.nodeId,
    selector: target.selector,
    property: 'data-design-structural-proposal',
    value: 'delete',
    editMetadata: editMetadataForTarget(target, 'structural-delete-proposal'),
  };
}

export function buildElementTextReplaceOperation(
  target: EditElementOperationTarget,
  replacement: EditElementReplacement,
): PreviewOperation {
  return {
    id: `edit-text-replace-${safeOperationSuffix(target.label)}`,
    kind: 'text-content',
    nodeId: target.nodeId,
    selector: target.selector,
    property: 'textContent',
    value: replacement.value,
    editMetadata: editMetadataForTarget(target, 'text-replace'),
  };
}

export function buildElementImageReplaceOperation(
  target: EditElementOperationTarget,
  replacement: EditElementReplacement,
): PreviewOperation {
  return {
    id: `edit-image-replace-${safeOperationSuffix(target.label)}`,
    kind: 'attribute-toggle',
    nodeId: target.nodeId,
    selector: target.selector,
    property: 'src',
    value: replacement.value,
    editMetadata: editMetadataForTarget(target, 'asset-replace'),
  };
}

export function buildElementIconReplaceOperation(
  target: EditElementOperationTarget,
  replacement: EditElementReplacement,
): PreviewOperation {
  return {
    id: `edit-icon-replace-${safeOperationSuffix(target.label)}`,
    kind: 'attribute-toggle',
    nodeId: target.nodeId,
    selector: target.selector,
    property: 'data-design-icon-replacement',
    value: replacement.value,
    editMetadata: editMetadataForTarget(target, 'icon-replace'),
  };
}

export function buildElementComponentReplaceOperation(
  target: EditElementOperationTarget,
  replacement: EditElementReplacement,
): PreviewOperation {
  return {
    id: `edit-component-replace-${safeOperationSuffix(target.label)}`,
    kind: 'attribute-toggle',
    nodeId: target.nodeId,
    selector: target.selector,
    property: 'data-design-component-replacement',
    value: replacement.value,
    editMetadata: editMetadataForTarget(target, 'component-replace'),
  };
}

function selectMoveStrategy(layoutContext?: PreviewLayoutContext): EditMoveStrategy {
  if (!layoutContext) return 'transform';
  if (layoutContext.target.position === 'absolute' || layoutContext.target.position === 'fixed')
    return 'position';
  if (layoutContext.parent.display.includes('flex')) return 'flex-order';
  if (layoutContext.parent.display.includes('grid')) return 'grid-placement';
  if (
    layoutContext.parent.display.includes('table') ||
    layoutContext.target.display.includes('table')
  )
    return 'preview-only';
  return 'transform';
}

function selectResizeStrategy(layoutContext?: PreviewLayoutContext): EditMoveStrategy {
  if (!layoutContext) return 'width-height';
  if (layoutContext.parent.display.includes('grid')) return 'grid-placement';
  if (
    layoutContext.parent.display.includes('table') ||
    layoutContext.target.display.includes('table')
  )
    return 'preview-only';
  return 'width-height';
}

function editMetadataForTarget(
  target: EditElementOperationTarget,
  strategy: EditMoveStrategy,
): PreviewOperation['editMetadata'] {
  return {
    strategy,
    layoutContext: target.layoutContext
      ? {
          parentDisplay: target.layoutContext.parent.display,
          parentPosition: target.layoutContext.parent.position,
          targetDisplay: target.layoutContext.target.display,
          targetPosition: target.layoutContext.target.position,
        }
      : undefined,
  };
}

function safeOperationSuffix(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'target'
  );
}
