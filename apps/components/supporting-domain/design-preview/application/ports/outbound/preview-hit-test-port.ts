import type {
  PreviewDropZone,
  PreviewHitTestCandidate,
  PreviewHitTestPoint,
  PreviewHitTestResult,
  PreviewDropMode,
} from '../../../domain/preview-placement/index.js';

export type PreviewHitTestPort = {
  dropZones(): PreviewDropZone[];
  layoutContextRevision(): number;
  hitTest(input: {
    point: PreviewHitTestPoint;
    candidate: PreviewHitTestCandidate;
    mode: PreviewDropMode;
    layoutContextRevision?: number;
  }): PreviewHitTestResult;
};
