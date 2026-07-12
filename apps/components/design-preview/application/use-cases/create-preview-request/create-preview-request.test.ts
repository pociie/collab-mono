import { describe, expect, it } from 'vitest';
import { DESIGN_PREVIEW_PROTOCOL } from '../../../domain/preview-protocol/index.js';
import {
  createApplyRequest,
  createHandshakeRequest,
  createInteractionModeRequest,
  createMeasureRequest,
  createPreviewErrorResponse,
  createPreviewOkResponse,
  createResetRequest,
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

    expect(handshake).toMatchObject({ protocol: DESIGN_PREVIEW_PROTOCOL, kind: 'handshake', appId: 'preview-app' });
    expect(measure).toMatchObject({ protocol: DESIGN_PREVIEW_PROTOCOL, kind: 'measure', nodeId: 'node-a' });
    expect(apply).toMatchObject({ protocol: DESIGN_PREVIEW_PROTOCOL, kind: 'apply', operation: { id: 'op-a' } });
    expect(reset).toMatchObject({ protocol: DESIGN_PREVIEW_PROTOCOL, kind: 'reset', operationIds: ['op-a'] });
    expect(mode).toMatchObject({ protocol: DESIGN_PREVIEW_PROTOCOL, kind: 'set-interaction-mode', mode: 'use-product' });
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
