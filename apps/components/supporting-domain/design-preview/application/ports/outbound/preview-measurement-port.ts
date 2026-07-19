import type { PreviewDocumentSize, PreviewMeasurement } from '../../../domain/preview-protocol/index.js';

export type PreviewMeasurementPort = {
  measureTarget(input: { nodeId?: string; selector?: string; scrollIntoView?: boolean }): PreviewMeasurement;
  documentSize(): PreviewDocumentSize;
};
