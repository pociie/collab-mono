import { describe, expect, it } from 'vitest';
import type { PreviewHostState } from '../../../domain/preview-host/index.js';
import type { PreviewMeasurementPort } from '../../ports/outbound/preview-measurement-port.js';
import type { PreviewOperationPort } from '../../ports/outbound/preview-operation-port.js';
import type { PreviewTargetRegistryPort } from '../../ports/outbound/preview-target-registry-port.js';
import { createApplyRequest, createHandshakeRequest, createInteractionModeRequest, createMeasureRequest, createResetRequest } from '../create-preview-request/create-preview-request.js';
import { handlePreviewRequest } from './handle-preview-request.js';

const targetRegistry: PreviewTargetRegistryPort = {
  editableNodeIds: () => ['dashboard-panel'],
  resolveSelector: (_nodeId, selector) => selector,
};

const measurement: PreviewMeasurementPort = {
  measureTarget: input => ({
    nodeId: input.nodeId,
    selector: input.selector ?? '[data-component]',
    rect: null,
    matchCount: 0,
  }),
  documentSize: () => ({ width: 1280, height: 720 }),
};

const operation: PreviewOperationPort = {
  apply: () => ({ matchCount: 2 }),
  reset: operationIds => ({ resetCount: operationIds?.length ?? 0 }),
};

function state(): PreviewHostState {
  return { interactionMode: 'select' };
}

describe('handlePreviewRequest', () => {
  it('responds to handshake with host capabilities', () => {
    const response = handlePreviewRequest(
      createHandshakeRequest('dashboard'),
      { targetRegistry, measurement, operation },
      { appId: 'dashboard', state: state() },
    );

    expect(response.ok).toBe(true);
    expect(response.payload).toEqual(expect.objectContaining({
      appId: 'dashboard',
      editableNodeIds: ['dashboard-panel'],
      documentSize: { width: 1280, height: 720 },
    }));
  });

  it('applies preview operations and returns a measurement', () => {
    const response = handlePreviewRequest(
      createApplyRequest({
        id: 'op-1',
        kind: 'css-variable',
        nodeId: 'dashboard-panel',
        selector: '[data-component="dashboard-panel"]',
        property: '--panel-gap',
        value: '12px',
      }),
      { targetRegistry, measurement, operation },
      { appId: 'dashboard', state: state() },
    );

    expect(response.ok).toBe(true);
    expect(response.payload?.operationId).toBe('op-1');
    expect(response.payload?.resetCount).toBe(2);
  });

  it('updates interaction mode through shared host state', () => {
    const hostState = state();
    const response = handlePreviewRequest(
      createInteractionModeRequest('use-product'),
      { targetRegistry, measurement, operation },
      { appId: 'dashboard', state: hostState },
    );

    expect(response.ok).toBe(true);
    expect(response.payload?.interactionMode).toBe('use-product');
    expect(hostState.interactionMode).toBe('use-product');
  });

  it('measures and resets preview targets', () => {
    const measureResponse = handlePreviewRequest(
      createMeasureRequest('dashboard-panel', '[data-component="dashboard-panel"]'),
      { targetRegistry, measurement, operation },
      { appId: 'dashboard', state: state() },
    );
    const resetResponse = handlePreviewRequest(
      createResetRequest(['op-1', 'op-2']),
      { targetRegistry, measurement, operation },
      { appId: 'dashboard', state: state() },
    );

    expect(measureResponse.ok).toBe(true);
    expect(measureResponse.payload?.measurement?.selector).toBe('[data-component="dashboard-panel"]');
    expect(resetResponse.ok).toBe(true);
    expect(resetResponse.payload?.resetCount).toBe(2);
  });

  it('returns protocol errors from failing ports', () => {
    const response = handlePreviewRequest(
      createMeasureRequest('dashboard-panel'),
      {
        targetRegistry,
        measurement: {
          ...measurement,
          measureTarget: () => {
            throw new Error('measurement failed');
          },
        },
        operation,
      },
      { appId: 'dashboard', state: state() },
    );

    expect(response.ok).toBe(false);
    expect(response.error).toBe('measurement failed');
  });
});
