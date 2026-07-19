import {
  createPreviewErrorResponse,
  createPreviewOkResponse,
} from '../create-preview-request/create-preview-request.js';
import {
  DEFAULT_PREVIEW_SUPPORTED_KINDS,
  type PreviewHostState,
} from '../../../domain/preview-host/index.js';
import {
  DESIGN_PREVIEW_PROTOCOL,
  type DesignPreviewRequest,
  type DesignPreviewResponse,
  type DesignPreviewRequestKind,
} from '../../../domain/preview-protocol/index.js';
import type { PreviewMeasurementPort } from '../../ports/outbound/preview-measurement-port.js';
import type { PreviewOperationPort } from '../../ports/outbound/preview-operation-port.js';
import type { PreviewTargetRegistryPort } from '../../ports/outbound/preview-target-registry-port.js';

export type HandlePreviewRequestPorts = {
  targetRegistry: PreviewTargetRegistryPort;
  measurement: PreviewMeasurementPort;
  operation: PreviewOperationPort;
};

export type HandlePreviewRequestOptions = {
  appId: string;
  supportedKinds?: DesignPreviewRequestKind[];
  state: PreviewHostState;
};

export function handlePreviewRequest(
  request: DesignPreviewRequest,
  ports: HandlePreviewRequestPorts,
  options: HandlePreviewRequestOptions,
): DesignPreviewResponse {
  try {
    if (request.kind === 'handshake') {
      return createPreviewOkResponse(request, {
        protocolVersion: DESIGN_PREVIEW_PROTOCOL,
        appId: options.appId,
        supportedKinds: options.supportedKinds ?? DEFAULT_PREVIEW_SUPPORTED_KINDS,
        editableNodeIds: ports.targetRegistry.editableNodeIds(),
        documentSize: ports.measurement.documentSize(),
      });
    }

    if (request.kind === 'measure') {
      return createPreviewOkResponse(request, {
        measurement: ports.measurement.measureTarget({
          nodeId: request.nodeId,
          selector: request.selector,
        }),
      });
    }

    if (request.kind === 'apply') {
      const applied = ports.operation.apply(request.operation);
      return createPreviewOkResponse(request, {
        operationId: request.operation.id,
        measurement: ports.measurement.measureTarget({
          nodeId: request.operation.nodeId,
          selector: request.operation.selector,
        }),
        resetCount: applied.matchCount,
      });
    }

    if (request.kind === 'reset') {
      const reset = ports.operation.reset(request.operationIds);
      return createPreviewOkResponse(request, { resetCount: reset.resetCount });
    }

    options.state.interactionMode = request.mode;
    return createPreviewOkResponse(request, { interactionMode: options.state.interactionMode });
  } catch (error) {
    return createPreviewErrorResponse(request, error);
  }
}
