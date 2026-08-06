import type { PreviewOperation } from '@collab/app-design-preview';

export interface PreviewTarget {
  appId: string;
  url: string;
}

export const DEFAULT_OBSERVER_PREVIEW_URL = 'http://127.0.0.1:5176/';
export const CONTROL_PREVIEW_EVENT = 'collab-design-editor:control-preview';

export {
  DESIGN_PREVIEW_PROTOCOL,
  isDesignPreviewDocumentSizeEvent,
  isDesignPreviewHoverEvent,
  isDesignPreviewResponse,
  isDesignPreviewSelectionEvent,
} from '@collab/app-design-preview';

export type {
  DesignPreviewHostEvent,
  DesignPreviewRequest,
  DesignPreviewRequestKind,
  DesignPreviewResponse,
  DesignPreviewResponsePayload,
  PlacementIntent,
  PreviewDocumentSize,
  PreviewComponentRecipeCatalogEntry,
  PreviewComponentRecipeExecutionReceipt,
  PreviewDropMode,
  PreviewDropTarget,
  PreviewDropZone,
  PreviewHitTestCandidate,
  PreviewHitTestPoint,
  PreviewHitTestResult,
  PreviewInteractionMode,
  PreviewLayoutContext,
  PreviewMeasurement,
  PreviewOperation,
  PreviewOperationKind,
  PreviewExecutableComponentRecipeCandidate,
  PreviewPlacementApplyResult,
  PreviewPlacementResetResult,
  PreviewRect,
  PreviewSelectionTarget,
  PreviewRuntimeBaselineReceipt,
  PreviewRuntimeBaselineRestoreResult,
} from '@collab/app-design-preview';

export type ControlPreviewRequest = {
  nodeId: string;
  controlId: string;
  label: string;
  operations: PreviewOperation[];
};
