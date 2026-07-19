import {
  DESIGN_PREVIEW_PROTOCOL,
  type DesignPreviewRequest,
  type DesignPreviewResponse,
  type PreviewInteractionMode,
  type PreviewOperation,
} from '../../../domain/preview-protocol/index.js';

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
