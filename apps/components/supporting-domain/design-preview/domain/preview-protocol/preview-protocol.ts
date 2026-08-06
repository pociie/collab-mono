import type {
  PlacementIntent,
  PreviewDropMode,
  PreviewDropTarget,
  PreviewDropZone,
  PreviewHitTestCandidate,
  PreviewHitTestPoint,
  PreviewHitTestResult,
} from '../preview-placement/index.js';
import {
  isPreviewPlacementResetInput,
  validatePreviewComponentRecipeCandidate,
  validatePreviewExecutableComponentRecipeCandidate,
  type PreviewComponentRecipeCandidate,
  type PreviewComponentRecipeCatalogEntry,
  type PreviewComponentRecipeExecutionReceipt,
  type PreviewExecutableComponentRecipeCandidate,
  type PreviewPlacementApplyResult,
  type PreviewPlacementReport,
  type PreviewPlacementResetResult,
} from '../preview-recipe/index.js';
import {
  isPreviewRuntimeBaselineReceipt,
  type PreviewRuntimeBaselineReceipt,
  type PreviewRuntimeBaselineRestoreResult,
} from '../preview-baseline/index.js';

export const DESIGN_PREVIEW_PROTOCOL = 'collab-design-preview/v1';

export type PreviewInteractionMode = 'select' | 'use-product' | 'edit-elements';

export type DesignPreviewRequestKind =
  | 'handshake'
  | 'measure'
  | 'apply'
  | 'reset'
  | 'set-interaction-mode'
  | 'hit-test'
  | 'report-component-recipe'
  | 'apply-component-recipe'
  | 'reset-component-recipe'
  | 'capture-runtime-baseline'
  | 'restore-runtime-baseline'
  | 'release-runtime-baseline';
export type DesignPreviewHostEventKind = 'ready' | 'selection' | 'hover' | 'document-size';

export type PreviewOperationKind =
  | 'css-variable'
  | 'class-toggle'
  | 'attribute-toggle'
  | 'inline-style'
  | 'text-content';

export type PreviewOperation = {
  id: string;
  kind: PreviewOperationKind;
  nodeId: string;
  selector?: string;
  property?: string;
  value?: string;
  enabled?: boolean;
  sourceBinding?: {
    kind: 'css-variable' | 'css-rule' | 'component-prop' | 'token-reference';
    targetFile?: string;
    tokenPath?: string;
    approvalRequired: true;
  };
  editMetadata?: {
    strategy?:
      | 'transform'
      | 'position'
      | 'flex-order'
      | 'grid-placement'
      | 'width-height'
      | 'display-none'
      | 'text-replace'
      | 'asset-replace'
      | 'icon-replace'
      | 'component-replace'
      | 'structural-delete-proposal'
      | 'visual-offset-preview'
      | 'preview-only';
    layoutContext?: {
      parentDisplay?: string;
      parentPosition?: string;
      targetDisplay?: string;
      targetPosition?: string;
    };
  };
};

export type DesignPreviewRequest =
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'handshake';
      requestId: string;
      appId?: string;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'measure';
      requestId: string;
      nodeId?: string;
      selector?: string;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'apply';
      requestId: string;
      operation: PreviewOperation;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'reset';
      requestId: string;
      operationIds?: string[];
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'set-interaction-mode';
      requestId: string;
      mode: PreviewInteractionMode;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'hit-test';
      requestId: string;
      point: PreviewHitTestPoint;
      candidate: PreviewHitTestCandidate;
      mode: PreviewDropMode;
      layoutContextRevision?: number;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'report-component-recipe';
      requestId: string;
      candidate: PreviewComponentRecipeCandidate;
      zoneId: string;
      mode: PreviewDropMode;
      placementIntent: PlacementIntent;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'apply-component-recipe';
      requestId: string;
      operationId: string;
      candidate: PreviewExecutableComponentRecipeCandidate;
      zoneId: string;
      mode: PreviewDropMode;
      placementIntent: PlacementIntent;
      expectedRendererStateRevision: number;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'reset-component-recipe';
      requestId: string;
      receipt: PreviewComponentRecipeExecutionReceipt;
      expectedRendererStateRevision: number;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'capture-runtime-baseline';
      requestId: string;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'restore-runtime-baseline';
      requestId: string;
      receipt: PreviewRuntimeBaselineReceipt;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'release-runtime-baseline';
      requestId: string;
      receipt: PreviewRuntimeBaselineReceipt;
    };

export type PreviewRect = {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
};

export type PreviewDocumentSize = {
  width: number;
  height: number;
};

export type PreviewMeasurement = {
  nodeId?: string;
  selector: string;
  rect: PreviewRect | null;
  matchCount: number;
  layoutContext?: PreviewLayoutContext;
};

export type PreviewLayoutContext = {
  selector: string;
  target: {
    display: string;
    position: string;
    width: number;
    height: number;
    transform?: string;
  };
  parent: {
    selector?: string;
    display: string;
    position: string;
    flexDirection?: string;
    gridTemplateColumns?: string;
    gridTemplateRows?: string;
    gap?: string;
    alignItems?: string;
    justifyContent?: string;
  };
  siblings: Array<{
    selector: string;
    rect: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }>;
};

export type PreviewSelectionTarget = {
  selector: string;
  instanceSelector?: string;
  label: string;
  source: 'data-component' | 'data-slot' | 'semantic';
  editable?: boolean;
  selectionPath?: Array<{
    selector: string;
    label: string;
    source: 'data-component' | 'data-slot' | 'semantic';
    targetKind?: PreviewSelectionTarget['targetKind'];
  }>;
  nodeId?: string;
  targetKind?:
    | 'layout'
    | 'component'
    | 'container'
    | 'row'
    | 'cell'
    | 'text'
    | 'image'
    | 'icon'
    | 'state'
    | 'part'
    | 'slot';
  parentSelector?: string;
};

export type DesignPreviewResponsePayload = {
  protocolVersion?: string;
  appId?: string;
  supportedKinds?: DesignPreviewRequestKind[];
  editableNodeIds?: string[];
  measurement?: PreviewMeasurement;
  interactionMode?: PreviewInteractionMode;
  documentSize?: PreviewDocumentSize;
  operationId?: string;
  resetCount?: number;
  dropZones?: PreviewDropZone[];
  layoutContextRevision?: number;
  hitTest?: PreviewHitTestResult;
  dropTarget?: PreviewDropTarget;
  componentRecipes?: PreviewComponentRecipeCatalogEntry[];
  componentRecipeReport?: PreviewPlacementReport;
  componentRecipeApplyResult?: PreviewPlacementApplyResult;
  componentRecipeResetResult?: PreviewPlacementResetResult;
  rendererStateRevision?: number;
  runtimeBaselineReceipt?: PreviewRuntimeBaselineReceipt;
  runtimeBaselineRestoreResult?: PreviewRuntimeBaselineRestoreResult;
  runtimeBaselineReleased?: boolean;
};

export type DesignPreviewResponse = {
  protocol: typeof DESIGN_PREVIEW_PROTOCOL;
  kind: 'response';
  requestId: string;
  ok: boolean;
  responseTo: DesignPreviewRequestKind;
  payload?: DesignPreviewResponsePayload;
  error?: string;
};

export type DesignPreviewHostEvent =
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'ready';
      appId: string;
      editableNodeIds: string[];
      documentSize?: PreviewDocumentSize;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'document-size';
      appId: string;
      documentSize: PreviewDocumentSize;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'selection';
      appId: string;
      target: PreviewSelectionTarget;
    }
  | {
      protocol: typeof DESIGN_PREVIEW_PROTOCOL;
      kind: 'hover';
      appId: string;
      target: PreviewSelectionTarget | null;
      measurement?: PreviewMeasurement;
    };

export function isDesignPreviewRequest(value: unknown): value is DesignPreviewRequest {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  if (record.protocol !== DESIGN_PREVIEW_PROTOCOL || typeof record.requestId !== 'string') {
    return false;
  }

  if (record.kind === 'hit-test') {
    return (
      isPreviewHitTestPoint(record.point) &&
      isPreviewHitTestCandidate(record.candidate) &&
      isPreviewDropMode(record.mode) &&
      (record.layoutContextRevision === undefined ||
        (typeof record.layoutContextRevision === 'number' &&
          Number.isInteger(record.layoutContextRevision) &&
          record.layoutContextRevision >= 0))
    );
  }

  if (record.kind === 'report-component-recipe') {
    return (
      validatePreviewComponentRecipeCandidate(record.candidate).valid &&
      typeof record.zoneId === 'string' &&
      record.zoneId.length > 0 &&
      isPreviewDropMode(record.mode) &&
      isPreviewRecipePlacementIntent(
        record.placementIntent,
        record.zoneId,
        record.mode,
        record.candidate as PreviewComponentRecipeCandidate,
      )
    );
  }

  if (record.kind === 'apply-component-recipe') {
    return (
      typeof record.operationId === 'string' &&
      record.operationId.length > 0 &&
      validatePreviewExecutableComponentRecipeCandidate(record.candidate).valid &&
      typeof record.zoneId === 'string' &&
      record.zoneId.length > 0 &&
      isPreviewDropMode(record.mode) &&
      isNonNegativeInteger(record.expectedRendererStateRevision) &&
      isPreviewRecipePlacementIntent(
        record.placementIntent,
        record.zoneId,
        record.mode,
        record.candidate as PreviewExecutableComponentRecipeCandidate,
      )
    );
  }

  if (record.kind === 'reset-component-recipe') {
    return isPreviewPlacementResetInput({
      receipt: record.receipt,
      expectedRendererStateRevision: record.expectedRendererStateRevision,
    });
  }

  if (record.kind === 'capture-runtime-baseline') return true;

  if (record.kind === 'restore-runtime-baseline' || record.kind === 'release-runtime-baseline') {
    return isPreviewRuntimeBaselineReceipt(record.receipt);
  }

  return (
    record.kind === 'handshake' ||
    record.kind === 'measure' ||
    record.kind === 'apply' ||
    record.kind === 'reset' ||
    record.kind === 'set-interaction-mode'
  );
}

export function isDesignPreviewResponse(value: unknown): value is DesignPreviewResponse {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    record.protocol === DESIGN_PREVIEW_PROTOCOL &&
    record.kind === 'response' &&
    typeof record.requestId === 'string'
  );
}

export function isDesignPreviewSelectionEvent(
  value: unknown,
): value is Extract<DesignPreviewHostEvent, { kind: 'selection' }> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  const target = record.target as Record<string, unknown> | undefined;
  return (
    record.protocol === DESIGN_PREVIEW_PROTOCOL &&
    record.kind === 'selection' &&
    Boolean(target) &&
    typeof target?.selector === 'string' &&
    typeof target?.label === 'string'
  );
}

export function isDesignPreviewHoverEvent(
  value: unknown,
): value is Extract<DesignPreviewHostEvent, { kind: 'hover' }> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  const target = record.target as Record<string, unknown> | null | undefined;
  return (
    record.protocol === DESIGN_PREVIEW_PROTOCOL &&
    record.kind === 'hover' &&
    (target === null ||
      (Boolean(target) &&
        typeof target?.selector === 'string' &&
        typeof target?.label === 'string'))
  );
}

export function isDesignPreviewDocumentSizeEvent(
  value: unknown,
): value is Extract<DesignPreviewHostEvent, { kind: 'document-size' }> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  const documentSize = record.documentSize as Record<string, unknown> | undefined;
  return (
    record.protocol === DESIGN_PREVIEW_PROTOCOL &&
    record.kind === 'document-size' &&
    Boolean(documentSize) &&
    typeof documentSize?.width === 'number' &&
    typeof documentSize?.height === 'number'
  );
}

function isPreviewHitTestPoint(value: unknown): value is PreviewHitTestPoint {
  if (!value || typeof value !== 'object') return false;
  const point = value as Record<string, unknown>;
  return (
    point.coordinateSpace === 'preview-viewport' &&
    typeof point.x === 'number' &&
    Number.isFinite(point.x) &&
    typeof point.y === 'number' &&
    Number.isFinite(point.y)
  );
}

function isPreviewHitTestCandidate(value: unknown): value is PreviewHitTestCandidate {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.kind === 'executable-variant' ||
      candidate.kind === 'image-concept' ||
      candidate.kind === 'recipe' ||
      candidate.kind === 'component-recipe') &&
    typeof candidate.requiredCapability === 'string' &&
    candidate.requiredCapability.length > 0
  );
}

function isPreviewDropMode(value: unknown): value is PreviewDropMode {
  return value === 'replace' || value === 'inside' || value === 'before' || value === 'after';
}

function isPreviewRecipePlacementIntent(
  value: unknown,
  zoneId: string,
  mode: PreviewDropMode,
  candidate: PreviewComponentRecipeCandidate | PreviewExecutableComponentRecipeCandidate,
) {
  if (!value || typeof value !== 'object') return false;
  const intent = value as Record<string, unknown>;
  const point = intent.normalizedPoint as Record<string, unknown> | undefined;
  return (
    intent.mode === mode &&
    intent.containerTargetId === zoneId &&
    intent.requiredCapability === candidate.requiredCapability &&
    typeof intent.layoutContextRevision === 'number' &&
    Number.isInteger(intent.layoutContextRevision) &&
    intent.layoutContextRevision >= 0 &&
    Boolean(point) &&
    typeof point?.x === 'number' &&
    Number.isFinite(point.x) &&
    point.x >= 0 &&
    point.x <= 1 &&
    typeof point?.y === 'number' &&
    Number.isFinite(point.y) &&
    point.y >= 0 &&
    point.y <= 1 &&
    (intent.anchorTargetId === undefined || typeof intent.anchorTargetId === 'string') &&
    (intent.siblingHint === undefined || typeof intent.siblingHint === 'string')
  );
}

function isNonNegativeInteger(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}
