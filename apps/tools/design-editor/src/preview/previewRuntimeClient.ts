import {
  createApplyRequest as createSharedApplyRequest,
  createComponentRecipeApplyRequest as createSharedComponentRecipeApplyRequest,
  createComponentRecipeResetRequest as createSharedComponentRecipeResetRequest,
  createHandshakeRequest as createSharedHandshakeRequest,
  createHitTestRequest as createSharedHitTestRequest,
  createInteractionModeRequest as createSharedInteractionModeRequest,
  createMeasureRequest as createSharedMeasureRequest,
  createResetRequest as createSharedResetRequest,
  createRuntimeBaselineCaptureRequest as createSharedRuntimeBaselineCaptureRequest,
  createRuntimeBaselineReleaseRequest as createSharedRuntimeBaselineReleaseRequest,
  createRuntimeBaselineRestoreRequest as createSharedRuntimeBaselineRestoreRequest,
  type DesignPreviewRequest,
  type DesignPreviewResponse,
  type PreviewInteractionMode,
  type PreviewDropMode,
  type PreviewComponentRecipeExecutionReceipt,
  type PreviewExecutableComponentRecipeCandidate,
  type PreviewHitTestCandidate,
  type PreviewHitTestPoint,
  type PlacementIntent,
  type PreviewOperation,
  type PreviewRuntimeBaselineReceipt,
} from '@collab/app-design-preview';
import {
  createPreviewHostUrl,
  sendPreviewRequestToFrame,
} from '@collab/app-design-preview/composition';

const REQUEST_TIMEOUT_MS = 3000;

export function createPreviewUrl(baseUrl: string) {
  return createPreviewHostUrl(baseUrl, {
    allowedOrigins: typeof window === 'undefined' ? undefined : [window.location.origin],
  });
}

export async function sendPreviewRequest(
  iframe: HTMLIFrameElement,
  request: DesignPreviewRequest,
): Promise<DesignPreviewResponse> {
  return sendPreviewRequestToFrame(iframe, request, {
    timeoutMs: REQUEST_TIMEOUT_MS,
    timeoutMessage: `Preview host did not respond to ${request.kind}. Enable designPreviewHost=1 on the preview URL or set VITE_AGENT_OBSERVER_DESIGN_PREVIEW_HOST=enabled.`,
  });
}

export function createHandshakeRequest(): DesignPreviewRequest {
  return createSharedHandshakeRequest('agent-runtime-observer');
}

export function createMeasureRequest(nodeId?: string, selector?: string): DesignPreviewRequest {
  return createSharedMeasureRequest(nodeId, selector);
}

export function createApplyRequest(operation: PreviewOperation): DesignPreviewRequest {
  return createSharedApplyRequest(operation);
}

export function createResetRequest(operationIds?: string[]): DesignPreviewRequest {
  return createSharedResetRequest(operationIds);
}

export function createRuntimeBaselineCaptureRequest(): DesignPreviewRequest {
  return createSharedRuntimeBaselineCaptureRequest();
}

export function createRuntimeBaselineRestoreRequest(
  receipt: PreviewRuntimeBaselineReceipt,
): DesignPreviewRequest {
  return createSharedRuntimeBaselineRestoreRequest(receipt);
}

export function createRuntimeBaselineReleaseRequest(
  receipt: PreviewRuntimeBaselineReceipt,
): DesignPreviewRequest {
  return createSharedRuntimeBaselineReleaseRequest(receipt);
}

export function createComponentRecipeApplyRequest(input: {
  operationId: string;
  candidate: PreviewExecutableComponentRecipeCandidate;
  zoneId: string;
  mode: PreviewDropMode;
  placementIntent: PlacementIntent;
  expectedRendererStateRevision: number;
}): DesignPreviewRequest {
  return createSharedComponentRecipeApplyRequest(input);
}

export function createComponentRecipeResetRequest(input: {
  receipt: PreviewComponentRecipeExecutionReceipt;
  expectedRendererStateRevision: number;
}): DesignPreviewRequest {
  return createSharedComponentRecipeResetRequest(input);
}

export function createInteractionModeRequest(mode: PreviewInteractionMode): DesignPreviewRequest {
  return createSharedInteractionModeRequest(mode);
}

export function createHitTestRequest(input: {
  point: PreviewHitTestPoint;
  candidate: PreviewHitTestCandidate;
  mode: PreviewDropMode;
  layoutContextRevision?: number;
}): DesignPreviewRequest {
  return createSharedHitTestRequest(input);
}

export function createHighlightOperation(
  nodeId: string,
  selector?: string,
  operationSuffix = nodeId,
): PreviewOperation {
  return {
    id: `highlight-${operationSuffix}`,
    kind: 'inline-style',
    nodeId,
    selector,
    property: 'outline',
    value: '3px solid var(--border-focus, var(--primary))',
  };
}
