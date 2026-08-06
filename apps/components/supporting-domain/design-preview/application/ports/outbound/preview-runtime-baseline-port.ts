import type {
  PreviewRuntimeBaselineReceipt,
  PreviewRuntimeBaselineRestoreResult,
} from '../../../domain/preview-baseline/index.js';

export type PreviewRuntimeBaselinePort = {
  capture(): PreviewRuntimeBaselineReceipt;
  restore(receipt: PreviewRuntimeBaselineReceipt): PreviewRuntimeBaselineRestoreResult;
  release(receipt: PreviewRuntimeBaselineReceipt): boolean;
};
