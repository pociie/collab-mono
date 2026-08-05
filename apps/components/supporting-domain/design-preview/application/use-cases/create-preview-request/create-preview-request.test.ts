import { describe, expect, it } from 'vitest';
import { DESIGN_PREVIEW_PROTOCOL } from '../../../domain/preview-protocol/index.js';
import {
  createApplyRequest,
  createHandshakeRequest,
  createHitTestRequest,
  createInteractionModeRequest,
  createMeasureRequest,
  createPreviewErrorResponse,
  createPreviewOkResponse,
  createResetRequest,
  createRuntimeBaselineCaptureRequest,
  createRuntimeBaselineReleaseRequest,
  createRuntimeBaselineRestoreRequest,
} from './create-preview-request.js';

describe('create preview protocol messages', () => {
  it('creates request messages with the shared protocol version', () => {
    const handshake = createHandshakeRequest('preview-app');
    const measure = createMeasureRequest('node-a', "[data-component='node-a']");
    const apply = createApplyRequest({
      id: 'op-a',
      kind: 'css-variable',
      nodeId: 'node-a',
      property: '--panel-gap',
      value: '8px',
    });
    const reset = createResetRequest(['op-a']);
    const mode = createInteractionModeRequest('use-product');
    const hitTest = createHitTestRequest({
      point: {
        x: 320,
        y: 180,
        coordinateSpace: 'preview-viewport',
      },
      candidate: {
        kind: 'executable-variant',
        requiredCapability: 'style-variant',
      },
      mode: 'inside',
      layoutContextRevision: 2,
    });
    const captureBaseline = createRuntimeBaselineCaptureRequest();
    const baselineReceipt = {
      schemaVersion: 'collab-design-preview/runtime-baseline-receipt/v1' as const,
      baselineId: 'baseline-1',
      appId: 'preview-app',
      stateHash: `sha256:${'a'.repeat(64)}` as const,
      operationCount: 1,
      capturedAt: '2026-08-05T00:00:00.000Z',
      atomic: true as const,
      sourceOwned: true as const,
    };
    const restoreBaseline = createRuntimeBaselineRestoreRequest(baselineReceipt);
    const releaseBaseline = createRuntimeBaselineReleaseRequest(baselineReceipt);

    expect(handshake).toMatchObject({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'handshake',
      appId: 'preview-app',
    });
    expect(measure).toMatchObject({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'measure',
      nodeId: 'node-a',
    });
    expect(apply).toMatchObject({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'apply',
      operation: { id: 'op-a' },
    });
    expect(reset).toMatchObject({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'reset',
      operationIds: ['op-a'],
    });
    expect(mode).toMatchObject({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'set-interaction-mode',
      mode: 'use-product',
    });
    expect(hitTest).toMatchObject({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'hit-test',
      mode: 'inside',
      layoutContextRevision: 2,
    });
    expect(captureBaseline.kind).toBe('capture-runtime-baseline');
    expect(restoreBaseline).toMatchObject({
      kind: 'restore-runtime-baseline',
      receipt: baselineReceipt,
    });
    expect(releaseBaseline).toMatchObject({
      kind: 'release-runtime-baseline',
      receipt: baselineReceipt,
    });
  });

  it('creates success and error responses for the original request', () => {
    const request = createMeasureRequest('node-a');

    expect(createPreviewOkResponse(request, { resetCount: 1 })).toMatchObject({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'response',
      requestId: request.requestId,
      ok: true,
      responseTo: 'measure',
    });
    expect(createPreviewErrorResponse(request, new Error('failed'))).toMatchObject({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'response',
      requestId: request.requestId,
      ok: false,
      responseTo: 'measure',
      error: 'failed',
    });
  });
});
