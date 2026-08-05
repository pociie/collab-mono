import { describe, expect, it } from 'vitest';
import type { PreviewHostState } from '../../../domain/preview-host/index.js';
import type { PreviewMeasurementPort } from '../../ports/outbound/preview-measurement-port.js';
import type { PreviewOperationPort } from '../../ports/outbound/preview-operation-port.js';
import type { PreviewTargetRegistryPort } from '../../ports/outbound/preview-target-registry-port.js';
import {
  createApplyRequest,
  createHandshakeRequest,
  createHitTestRequest,
  createInteractionModeRequest,
  createMeasureRequest,
  createResetRequest,
  createRuntimeBaselineCaptureRequest,
  createRuntimeBaselineReleaseRequest,
  createRuntimeBaselineRestoreRequest,
} from '../create-preview-request/create-preview-request.js';
import { handlePreviewRequest, type HandlePreviewRequestPorts } from './handle-preview-request.js';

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
    expect(response.payload).toEqual(
      expect.objectContaining({
        appId: 'dashboard',
        editableNodeIds: ['dashboard-panel'],
        documentSize: { width: 1280, height: 720 },
      }),
    );
    expect(response.payload?.supportedKinds).not.toContain('hit-test');
    expect(response.payload?.dropZones).toBeUndefined();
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
    expect(measureResponse.payload?.measurement?.selector).toBe(
      '[data-component="dashboard-panel"]',
    );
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

  it('routes capture, restore, and release through the source-owned runtime baseline port', () => {
    const receipt = {
      schemaVersion: 'collab-design-preview/runtime-baseline-receipt/v1' as const,
      baselineId: 'baseline-1',
      appId: 'dashboard',
      stateHash: `sha256:${'a'.repeat(64)}` as const,
      operationCount: 1,
      capturedAt: '2026-08-05T00:00:00.000Z',
      atomic: true as const,
      sourceOwned: true as const,
    };
    const runtimeBaseline = {
      capture: () => receipt,
      restore: () => ({
        restored: true as const,
        receipt,
        operationIds: ['op-1'],
        atomic: true as const,
        compensated: false as const,
      }),
      release: () => true,
    };
    const ports = { targetRegistry, measurement, operation, runtimeBaseline };

    expect(
      handlePreviewRequest(createRuntimeBaselineCaptureRequest(), ports, {
        appId: 'dashboard',
        state: state(),
      }).payload?.runtimeBaselineReceipt,
    ).toEqual(receipt);
    expect(
      handlePreviewRequest(createRuntimeBaselineRestoreRequest(receipt), ports, {
        appId: 'dashboard',
        state: state(),
      }).payload?.runtimeBaselineRestoreResult,
    ).toMatchObject({ restored: true, operationIds: ['op-1'] });
    expect(
      handlePreviewRequest(createRuntimeBaselineReleaseRequest(receipt), ports, {
        appId: 'dashboard',
        state: state(),
      }).payload?.runtimeBaselineReleased,
    ).toBe(true);
  });

  it('keeps hit testing opt-in and returns the host-owned target projection', () => {
    const request = createHitTestRequest({
      point: {
        x: 100,
        y: 80,
        coordinateSpace: 'preview-viewport',
      },
      candidate: {
        kind: 'executable-variant',
        requiredCapability: 'style-variant',
      },
      mode: 'inside',
    });
    const unsupported = handlePreviewRequest(
      request,
      { targetRegistry, measurement, operation },
      { appId: 'dashboard', state: state() },
    );
    const hitTest = {
      dropZones: () => [
        {
          id: 'dashboard-panel',
          selector: '[data-component="dashboard-panel"]',
          targetKind: 'container' as const,
          accepts: ['style-variant'],
          modes: ['inside' as const],
        },
      ],
      layoutContextRevision: () => 3,
      hitTest: (
        input: Parameters<NonNullable<HandlePreviewRequestPorts['hitTest']>['hitTest']>[0],
      ) => ({
        point: input.point,
        layoutContextRevision: 3,
        target: {
          zoneId: 'dashboard-panel',
          selector: '[data-component="dashboard-panel"]',
          mode: 'inside' as const,
          compatible: true,
        },
      }),
    };
    const ports = { targetRegistry, measurement, operation, hitTest };
    const options = {
      appId: 'dashboard',
      state: state(),
      supportedKinds: ['handshake', 'hit-test'] as const,
    };
    const supported = handlePreviewRequest(request, ports, {
      ...options,
      supportedKinds: [...options.supportedKinds],
    });
    const handshake = handlePreviewRequest(createHandshakeRequest('dashboard'), ports, {
      ...options,
      supportedKinds: [...options.supportedKinds],
    });

    expect(unsupported.ok).toBe(false);
    expect(unsupported.error).toContain('does not support');
    expect(supported.payload?.dropTarget?.zoneId).toBe('dashboard-panel');
    expect(supported.payload?.layoutContextRevision).toBe(3);
    expect(handshake.payload?.supportedKinds).toContain('hit-test');
    expect(handshake.payload?.dropZones).toHaveLength(1);
  });
});
