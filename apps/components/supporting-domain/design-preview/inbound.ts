export {
  createApplyRequest,
  createHandshakeRequest,
  createInteractionModeRequest,
  createMeasureRequest,
  createPreviewErrorResponse,
  createPreviewOkResponse,
  createPreviewRequestId,
  createResetRequest,
} from './application/use-cases/create-preview-request/create-preview-request.js';

export {
  DESIGN_PREVIEW_PROTOCOL,
  isDesignPreviewDocumentSizeEvent,
  isDesignPreviewHoverEvent,
  isDesignPreviewRequest,
  isDesignPreviewResponse,
  isDesignPreviewSelectionEvent,
} from './domain/preview-protocol/index.js';

export {
  DEFAULT_PREVIEW_SUPPORTED_KINDS,
} from './domain/preview-host/index.js';

export { describePreviewInterfaces } from './application/use-cases/describe-preview-interface/describe-preview-interface.js';

export type {
  DesignPreviewHostEvent,
  DesignPreviewHostEventKind,
  DesignPreviewRequest,
  DesignPreviewRequestKind,
  DesignPreviewResponse,
  DesignPreviewResponsePayload,
  PreviewDocumentSize,
  PreviewInteractionMode,
  PreviewLayoutContext,
  PreviewMeasurement,
  PreviewOperation,
  PreviewOperationKind,
  PreviewRect,
  PreviewSelectionTarget,
} from './domain/preview-protocol/index.js';

export type {
  InstalledPreviewHost,
  PreviewHostOptions,
  PreviewHostState,
  PreviewTargetDescriptor,
} from './domain/preview-host/index.js';

export type {
  PreviewCapability,
  PreviewInterfaceDescriptor,
} from './domain/preview-capability/index.js';
