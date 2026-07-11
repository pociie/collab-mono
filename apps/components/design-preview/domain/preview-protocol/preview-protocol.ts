export const DESIGN_PREVIEW_PROTOCOL = 'collab-design-preview/v1';

export type PreviewInteractionMode = 'select' | 'use-product' | 'edit-elements';

export type DesignPreviewRequestKind = 'handshake' | 'measure' | 'apply' | 'reset' | 'set-interaction-mode';
export type DesignPreviewHostEventKind = 'ready' | 'selection' | 'hover' | 'document-size';

export type PreviewOperationKind = 'css-variable' | 'class-toggle' | 'attribute-toggle' | 'inline-style' | 'text-content';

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
  return record.protocol === DESIGN_PREVIEW_PROTOCOL
    && (record.kind === 'handshake'
      || record.kind === 'measure'
      || record.kind === 'apply'
      || record.kind === 'reset'
      || record.kind === 'set-interaction-mode')
    && typeof record.requestId === 'string';
}

export function isDesignPreviewResponse(value: unknown): value is DesignPreviewResponse {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return record.protocol === DESIGN_PREVIEW_PROTOCOL
    && record.kind === 'response'
    && typeof record.requestId === 'string';
}

export function isDesignPreviewSelectionEvent(value: unknown): value is Extract<DesignPreviewHostEvent, { kind: 'selection' }> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  const target = record.target as Record<string, unknown> | undefined;
  return record.protocol === DESIGN_PREVIEW_PROTOCOL
    && record.kind === 'selection'
    && Boolean(target)
    && typeof target?.selector === 'string'
    && typeof target?.label === 'string';
}

export function isDesignPreviewHoverEvent(value: unknown): value is Extract<DesignPreviewHostEvent, { kind: 'hover' }> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  const target = record.target as Record<string, unknown> | null | undefined;
  return record.protocol === DESIGN_PREVIEW_PROTOCOL
    && record.kind === 'hover'
    && (target === null || (
      Boolean(target)
      && typeof target?.selector === 'string'
      && typeof target?.label === 'string'
    ));
}

export function isDesignPreviewDocumentSizeEvent(value: unknown): value is Extract<DesignPreviewHostEvent, { kind: 'document-size' }> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  const documentSize = record.documentSize as Record<string, unknown> | undefined;
  return record.protocol === DESIGN_PREVIEW_PROTOCOL
    && record.kind === 'document-size'
    && Boolean(documentSize)
    && typeof documentSize?.width === 'number'
    && typeof documentSize?.height === 'number';
}
