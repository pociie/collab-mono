import type {
  PreviewBaselineAwareOperationPort,
  PreviewOperationBaselineReceipt,
} from '../../../application/ports/outbound/preview-operation-port.js';
import type { PreviewRuntimeBaselinePort } from '../../../application/ports/outbound/preview-runtime-baseline-port.js';
import type {
  PreviewBaselineAwareVariantRendererPort,
  PreviewRendererBaselineReceipt,
  PreviewRendererBaselineRestoreResult,
} from '../../../application/ports/outbound/preview-variant-renderer-port.js';
import {
  PREVIEW_RUNTIME_BASELINE_RECEIPT_SCHEMA,
  previewCanonicalFingerprint,
  type PreviewRuntimeBaselineReceipt,
} from '../../../domain/preview-baseline/index.js';

type CapturedParts = {
  receipt: PreviewRuntimeBaselineReceipt;
  operation: PreviewOperationBaselineReceipt;
  renderer?: PreviewRendererBaselineReceipt;
};

export function createPreviewRuntimeBaselinePort(input: {
  appId: string;
  operation: PreviewBaselineAwareOperationPort;
  renderer?: PreviewBaselineAwareVariantRendererPort;
  now?: () => Date;
}): PreviewRuntimeBaselinePort {
  const baselines = new Map<string, CapturedParts>();
  let sequence = 0;

  const capture = (): PreviewRuntimeBaselineReceipt => {
    const operation = input.operation.captureBaseline();
    const renderer = input.renderer?.captureBaseline();
    const baselineId = `preview-runtime-baseline-${++sequence}`;
    const receipt: PreviewRuntimeBaselineReceipt = {
      schemaVersion: PREVIEW_RUNTIME_BASELINE_RECEIPT_SCHEMA,
      baselineId,
      appId: input.appId,
      stateHash: previewCanonicalFingerprint({
        appId: input.appId,
        operationStateHash: operation.stateHash,
        rendererStateHash: renderer?.stateHash ?? null,
      }),
      operationCount: operation.operationIds.length,
      ...(renderer ? { rendererStateRevision: renderer.rendererStateRevision } : {}),
      capturedAt: (input.now?.() ?? new Date()).toISOString(),
      atomic: true,
      sourceOwned: true,
    };
    baselines.set(baselineId, { receipt, operation, ...(renderer ? { renderer } : {}) });
    return { ...receipt };
  };

  return {
    capture,
    restore(receipt) {
      const baseline = baselines.get(receipt.baselineId);
      if (!baseline) return restoreFailure(receipt.baselineId, 'baseline-not-found', false);
      if (previewCanonicalFingerprint(baseline.receipt) !== previewCanonicalFingerprint(receipt)) {
        return restoreFailure(receipt.baselineId, 'receipt-mismatch', false);
      }

      const compensationOperation = input.operation.captureBaseline();
      const compensationRenderer = input.renderer?.captureBaseline();
      let rendererResult: PreviewRendererBaselineRestoreResult | undefined;
      const operationRestored = input.operation.restoreBaseline(baseline.operation);
      const rendererRestored = baseline.renderer
        ? Boolean(
            input.renderer &&
              (rendererResult = input.renderer.restoreBaseline(baseline.renderer)).restored,
          )
        : true;
      if (operationRestored && rendererRestored) {
        releaseParts(input.operation, input.renderer, compensationOperation, compensationRenderer);
        return {
          restored: true,
          receipt: { ...baseline.receipt },
          operationIds: [...baseline.operation.operationIds],
          ...(rendererResult
            ? {
                rendererStateRevision: rendererResult.rendererStateRevision,
                ...(rendererResult.activeRecipeReceipt
                  ? { activeRecipeReceipt: rendererResult.activeRecipeReceipt }
                  : {}),
              }
            : {}),
          atomic: true,
          compensated: false,
        };
      }

      const operationCompensated = input.operation.restoreBaseline(compensationOperation);
      const rendererCompensated = compensationRenderer
        ? Boolean(input.renderer?.restoreBaseline(compensationRenderer).restored)
        : true;
      releaseParts(input.operation, input.renderer, compensationOperation, compensationRenderer);
      return restoreFailure(
        receipt.baselineId,
        'restore-failed',
        operationCompensated && rendererCompensated,
      );
    },
    release(receipt) {
      const baseline = baselines.get(receipt.baselineId);
      if (!baseline) return false;
      if (previewCanonicalFingerprint(baseline.receipt) !== previewCanonicalFingerprint(receipt)) {
        return false;
      }
      baselines.delete(receipt.baselineId);
      releaseParts(input.operation, input.renderer, baseline.operation, baseline.renderer);
      return true;
    },
  };
}

function releaseParts(
  operationPort: PreviewBaselineAwareOperationPort,
  rendererPort: PreviewBaselineAwareVariantRendererPort | undefined,
  operation: PreviewOperationBaselineReceipt,
  renderer: PreviewRendererBaselineReceipt | undefined,
) {
  operationPort.releaseBaseline(operation.baselineId);
  if (renderer) rendererPort?.releaseBaseline(renderer.baselineId);
}

function restoreFailure(
  baselineId: string,
  reason: 'baseline-not-found' | 'receipt-mismatch' | 'restore-failed',
  compensated: boolean,
) {
  return {
    restored: false as const,
    baselineId,
    reason,
    atomic: true as const,
    compensated,
  };
}
