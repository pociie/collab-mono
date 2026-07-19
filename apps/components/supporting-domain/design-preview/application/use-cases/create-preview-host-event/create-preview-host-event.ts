import {
  DESIGN_PREVIEW_PROTOCOL,
  type DesignPreviewHostEvent,
  type PreviewDocumentSize,
  type PreviewMeasurement,
  type PreviewSelectionTarget,
} from '../../../domain/preview-protocol/index.js';

export function createPreviewReadyEvent(input: {
  appId: string;
  editableNodeIds: string[];
  documentSize?: PreviewDocumentSize;
}): Extract<DesignPreviewHostEvent, { kind: 'ready' }> {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'ready',
    appId: input.appId,
    editableNodeIds: input.editableNodeIds,
    documentSize: input.documentSize,
  };
}

export function createPreviewDocumentSizeEvent(input: {
  appId: string;
  documentSize: PreviewDocumentSize;
}): Extract<DesignPreviewHostEvent, { kind: 'document-size' }> {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'document-size',
    appId: input.appId,
    documentSize: input.documentSize,
  };
}

export function createPreviewHoverEvent(input: {
  appId: string;
  target: PreviewSelectionTarget | null;
  measurement?: PreviewMeasurement;
}): Extract<DesignPreviewHostEvent, { kind: 'hover' }> {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'hover',
    appId: input.appId,
    target: input.target,
    measurement: input.measurement,
  };
}

export function createPreviewSelectionEvent(input: {
  appId: string;
  target: PreviewSelectionTarget;
}): Extract<DesignPreviewHostEvent, { kind: 'selection' }> {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'selection',
    appId: input.appId,
    target: input.target,
  };
}
