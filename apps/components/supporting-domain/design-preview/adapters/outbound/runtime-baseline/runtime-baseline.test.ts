import { describe, expect, it } from 'vitest';
import type {
  PreviewBaselineAwareOperationPort,
  PreviewOperationBaselineReceipt,
} from '../../../application/ports/outbound/preview-operation-port.js';
import type {
  PreviewBaselineAwareVariantRendererPort,
  PreviewRendererBaselineReceipt,
} from '../../../application/ports/outbound/preview-variant-renderer-port.js';
import { createPreviewRuntimeBaselinePort } from './runtime-baseline.js';

describe('preview runtime baseline', () => {
  it('combines operation and renderer receipts and restores both exact parts', () => {
    const operation = operationPort();
    const renderer = rendererPort();
    const baseline = createPreviewRuntimeBaselinePort({
      appId: 'preview-app',
      operation,
      renderer,
      now: () => new Date('2026-08-05T00:00:00.000Z'),
    });

    const receipt = baseline.capture();
    operation.apply({ id: 'changed', kind: 'inline-style', nodeId: 'target' });
    const restored = baseline.restore(receipt);

    expect(receipt).toMatchObject({
      appId: 'preview-app',
      operationCount: 1,
      rendererStateRevision: 4,
      atomic: true,
      sourceOwned: true,
    });
    expect(receipt.stateHash).toMatch(/^sha256:[a-f0-9]{64}$/u);
    expect(restored).toMatchObject({
      restored: true,
      operationIds: ['baseline-operation'],
      rendererStateRevision: 5,
      atomic: true,
      compensated: false,
    });
  });

  it('rejects a modified outer receipt before mutating either part', () => {
    const operation = operationPort();
    const renderer = rendererPort();
    const baseline = createPreviewRuntimeBaselinePort({ appId: 'preview-app', operation, renderer });
    const receipt = baseline.capture();

    expect(
      baseline.restore({ ...receipt, stateHash: `sha256:${'0'.repeat(64)}` }),
    ).toMatchObject({ restored: false, reason: 'receipt-mismatch', compensated: false });
  });
});

function operationPort(): PreviewBaselineAwareOperationPort {
  let sequence = 0;
  let active = ['baseline-operation'];
  const captures = new Map<string, PreviewOperationBaselineReceipt>();
  return {
    apply(operation) {
      active.push(operation.id);
      return { matchCount: 1 };
    },
    reset() {
      const resetCount = active.length;
      active = [];
      return { resetCount };
    },
    captureBaseline() {
      const receipt = {
        baselineId: `operation-${++sequence}`,
        stateHash: `sha256:${String(sequence).padStart(64, '0')}` as const,
        operationIds: [...active],
      };
      captures.set(receipt.baselineId, receipt);
      return receipt;
    },
    restoreBaseline(receipt) {
      const stored = captures.get(receipt.baselineId);
      if (!stored || stored.stateHash !== receipt.stateHash) return false;
      active = [...stored.operationIds];
      return true;
    },
    releaseBaseline(id) {
      return captures.delete(id);
    },
  };
}

function rendererPort(): PreviewBaselineAwareVariantRendererPort {
  let sequence = 0;
  let revision = 4;
  const captures = new Map<string, PreviewRendererBaselineReceipt>();
  return {
    listComponentRecipes: () => [],
    verifyCandidateHash: () => true,
    reportPlacement: input => ({
      compatible: false,
      disposition: 'blocked',
      candidateId: input.candidate.candidateId,
      reason: 'recipe-not-registered',
      mutationApplied: false,
      sourceApplyAllowed: false,
    }),
    rendererStateRevision: () => revision,
    applyPlacement: input => ({
      applied: false,
      disposition: 'blocked',
      operationId: input.operationId,
      reason: 'recipe-not-registered',
      stateChanged: false,
      rollbackPerformed: false,
      atomic: true,
      domMutationApplied: false,
      sourceApplyAllowed: false,
    }),
    resetPlacement: input => ({
      reset: false,
      operationId: input.receipt.operationId,
      reason: 'operation-not-found',
      stateChanged: false,
      rollbackPerformed: false,
      atomic: true,
      domMutationApplied: false,
      sourceApplyAllowed: false,
    }),
    captureBaseline() {
      const receipt = {
        baselineId: `renderer-${++sequence}`,
        stateHash: `sha256:${String(sequence + 100).padStart(64, '0')}` as const,
        rendererStateRevision: revision,
      };
      captures.set(receipt.baselineId, receipt);
      return receipt;
    },
    restoreBaseline(receipt) {
      const stored = captures.get(receipt.baselineId);
      if (!stored || stored.stateHash !== receipt.stateHash) {
        return { restored: false, rendererStateRevision: revision };
      }
      revision += 1;
      return { restored: true, rendererStateRevision: revision };
    },
    releaseBaseline(id) {
      return captures.delete(id);
    },
  };
}
