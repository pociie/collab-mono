import type { PreviewOperation } from '../../../domain/preview-protocol/index.js';
import type { PreviewSha256 } from '../../../domain/preview-baseline/index.js';

export type PreviewOperationBaselineReceipt = {
  baselineId: string;
  stateHash: PreviewSha256;
  operationIds: string[];
};

export type PreviewOperationPort = {
  apply(operation: PreviewOperation): { matchCount: number };
  reset(operationIds?: string[]): { resetCount: number };
};

export type PreviewBaselineAwareOperationPort = PreviewOperationPort & {
  captureBaseline(): PreviewOperationBaselineReceipt;
  restoreBaseline(receipt: PreviewOperationBaselineReceipt): boolean;
  releaseBaseline(baselineId: string): boolean;
};

export function isPreviewBaselineAwareOperationPort(
  value: PreviewOperationPort,
): value is PreviewBaselineAwareOperationPort {
  const candidate = value as Partial<PreviewBaselineAwareOperationPort>;
  return (
    typeof candidate.captureBaseline === 'function' &&
    typeof candidate.restoreBaseline === 'function' &&
    typeof candidate.releaseBaseline === 'function'
  );
}
