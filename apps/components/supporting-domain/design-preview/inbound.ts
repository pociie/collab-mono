export {
  createApplyRequest,
  createComponentRecipeApplyRequest,
  createComponentRecipeReportRequest,
  createComponentRecipeResetRequest,
  createHandshakeRequest,
  createHitTestRequest,
  createInteractionModeRequest,
  createMeasureRequest,
  createPreviewErrorResponse,
  createPreviewOkResponse,
  createPreviewRequestId,
  createResetRequest,
  createRuntimeBaselineCaptureRequest,
  createRuntimeBaselineReleaseRequest,
  createRuntimeBaselineRestoreRequest,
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
  PREVIEW_COMPONENT_RECIPE_APPLY_SUPPORTED_KIND,
  PREVIEW_COMPONENT_RECIPE_REPORT_SUPPORTED_KIND,
  PREVIEW_COMPONENT_RECIPE_RESET_SUPPORTED_KIND,
  PREVIEW_PLACEMENT_SUPPORTED_KIND,
  PREVIEW_RUNTIME_BASELINE_SUPPORTED_KINDS,
} from './domain/preview-host/index.js';

export {
  PREVIEW_RUNTIME_BASELINE_RECEIPT_SCHEMA,
  isPreviewRuntimeBaselineReceipt,
} from './domain/preview-baseline/index.js';

export type {
  PreviewRuntimeBaselineReceipt,
  PreviewRuntimeBaselineRestoreResult,
} from './domain/preview-baseline/index.js';

export {
  createPlacementIntent,
  hitTestPreviewDropZones,
  PREVIEW_HIT_TEST_COORDINATE_SPACE,
} from './domain/preview-placement/index.js';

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
  PlacementIntent,
  PreviewDropMode,
  PreviewDropTarget,
  PreviewDropZone,
  PreviewDropZoneRect,
  PreviewDropZoneSnapshot,
  PreviewHitTestCandidate,
  PreviewHitTestPoint,
  PreviewHitTestResult,
} from './domain/preview-placement/index.js';

export {
  createBlockedPreviewPlacementReport,
  createPreviewComponentRecipeCandidateCanonicalKey,
  createPreviewExecutableComponentRecipeCandidateCanonicalKey,
  isPreviewComponentRecipeDescriptor,
  isPreviewComponentRecipeCatalogEntry,
  isPreviewPlacementApplyResultForInput,
  isPreviewPlacementReportForCandidate,
  isPreviewPlacementResetInput,
  isPreviewPlacementResetResultForInput,
  PREVIEW_COMPONENT_RECIPE_CANDIDATE_SCHEMA,
  PREVIEW_EXECUTABLE_COMPONENT_RECIPE_CANDIDATE_SCHEMA,
  validatePreviewComponentRecipeCandidate,
  validatePreviewExecutableComponentRecipeCandidate,
} from './domain/preview-recipe/index.js';

export type {
  PreviewComponentRecipeCandidate,
  PreviewComponentRecipeCandidateValidation,
  PreviewComponentRecipeCatalogEntry,
  PreviewComponentRecipeDescriptor,
  PreviewComponentRecipeExecutionReceipt,
  PreviewExecutableComponentRecipeCandidate,
  PreviewExecutableComponentRecipeCandidateValidation,
  PreviewExecutableComponentRecipeDescriptor,
  PreviewExecutableVariantPlacement,
  PreviewJsonValue,
  PreviewPlacementBlockReason,
  PreviewPlacementApplyBlockReason,
  PreviewPlacementApplyResult,
  PreviewPlacementReport,
  PreviewPlacementResetInput,
  PreviewPlacementResetResult,
  PreviewSha256,
  PreviewVariantPlacement,
} from './domain/preview-recipe/index.js';

export type {
  PreviewBaselineAwareVariantRendererPort,
  PreviewExecutableVariantRendererPort,
  PreviewRendererBaselineReceipt,
  PreviewRendererBaselineRestoreResult,
  PreviewVariantRendererPort,
} from './application/ports/outbound/preview-variant-renderer-port.js';
export {
  isPreviewBaselineAwareVariantRendererPort,
  isPreviewExecutableVariantRendererPort,
} from './application/ports/outbound/preview-variant-renderer-port.js';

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
