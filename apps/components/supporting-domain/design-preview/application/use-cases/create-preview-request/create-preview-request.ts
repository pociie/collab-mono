import {
  DESIGN_PREVIEW_PROTOCOL,
  type DesignPreviewRequest,
  type DesignPreviewResponse,
  type PreviewInteractionMode,
  type PreviewOperation,
} from '../../../domain/preview-protocol/index.js';
import type {
  PlacementIntent,
  PreviewDropMode,
  PreviewHitTestCandidate,
  PreviewHitTestPoint,
} from '../../../domain/preview-placement/index.js';
import type {
  PreviewComponentRecipeCandidate,
  PreviewComponentRecipeExecutionReceipt,
  PreviewExecutableComponentRecipeCandidate,
} from '../../../domain/preview-recipe/index.js';
import type { PreviewRuntimeBaselineReceipt } from '../../../domain/preview-baseline/index.js';

export function createPreviewRequestId(kind: string) {
  return `preview-${kind}-${Date.now().toString(36)}-${Math.random().toString(16).slice(2)}`;
}

export function createHandshakeRequest(appId?: string): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'handshake',
    requestId: createPreviewRequestId('handshake'),
    ...(appId ? { appId } : {}),
  };
}

export function createMeasureRequest(nodeId?: string, selector?: string): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'measure',
    requestId: createPreviewRequestId('measure'),
    nodeId,
    selector,
  };
}

export function createApplyRequest(operation: PreviewOperation): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'apply',
    requestId: createPreviewRequestId('apply'),
    operation,
  };
}

export function createResetRequest(operationIds?: string[]): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'reset',
    requestId: createPreviewRequestId('reset'),
    operationIds,
  };
}

export function createInteractionModeRequest(mode: PreviewInteractionMode): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'set-interaction-mode',
    requestId: createPreviewRequestId('interaction-mode'),
    mode,
  };
}

export function createHitTestRequest(input: {
  point: PreviewHitTestPoint;
  candidate: PreviewHitTestCandidate;
  mode: PreviewDropMode;
  layoutContextRevision?: number;
}): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'hit-test',
    requestId: createPreviewRequestId('hit-test'),
    ...input,
  };
}

export function createComponentRecipeReportRequest(input: {
  candidate: PreviewComponentRecipeCandidate;
  zoneId: string;
  mode: PreviewDropMode;
  placementIntent: PlacementIntent;
}): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'report-component-recipe',
    requestId: createPreviewRequestId('report-component-recipe'),
    ...input,
  };
}

export function createComponentRecipeApplyRequest(input: {
  operationId: string;
  candidate: PreviewExecutableComponentRecipeCandidate;
  zoneId: string;
  mode: PreviewDropMode;
  placementIntent: PlacementIntent;
  expectedRendererStateRevision: number;
}): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'apply-component-recipe',
    requestId: createPreviewRequestId('apply-component-recipe'),
    ...input,
  };
}

export function createComponentRecipeResetRequest(input: {
  receipt: PreviewComponentRecipeExecutionReceipt;
  expectedRendererStateRevision: number;
}): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'reset-component-recipe',
    requestId: createPreviewRequestId('reset-component-recipe'),
    ...input,
  };
}

export function createRuntimeBaselineCaptureRequest(): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'capture-runtime-baseline',
    requestId: createPreviewRequestId('capture-runtime-baseline'),
  };
}

export function createRuntimeBaselineRestoreRequest(
  receipt: PreviewRuntimeBaselineReceipt,
): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'restore-runtime-baseline',
    requestId: createPreviewRequestId('restore-runtime-baseline'),
    receipt,
  };
}

export function createRuntimeBaselineReleaseRequest(
  receipt: PreviewRuntimeBaselineReceipt,
): DesignPreviewRequest {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'release-runtime-baseline',
    requestId: createPreviewRequestId('release-runtime-baseline'),
    receipt,
  };
}

export function createPreviewOkResponse(
  request: DesignPreviewRequest,
  payload: NonNullable<DesignPreviewResponse['payload']>,
): DesignPreviewResponse {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'response',
    requestId: request.requestId,
    ok: true,
    responseTo: request.kind,
    payload,
  };
}

export function createPreviewErrorResponse(
  request: DesignPreviewRequest,
  error: unknown,
): DesignPreviewResponse {
  return {
    protocol: DESIGN_PREVIEW_PROTOCOL,
    kind: 'response',
    requestId: request.requestId,
    ok: false,
    responseTo: request.kind,
    error: error instanceof Error ? error.message : String(error),
  };
}
