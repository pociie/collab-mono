import type { PreviewOperation } from '../../../domain/preview-protocol/index.js';

export type PreviewOperationPort = {
  apply(operation: PreviewOperation): { matchCount: number };
  reset(operationIds?: string[]): { resetCount: number };
};
