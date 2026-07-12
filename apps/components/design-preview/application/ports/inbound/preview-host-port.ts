import type { DesignPreviewRequest, DesignPreviewResponse, PreviewInteractionMode } from '../../../domain/preview-protocol/index.js';

export type PreviewHostPort = {
  handleRequest(request: DesignPreviewRequest): DesignPreviewResponse;
  setInteractionMode(mode: PreviewInteractionMode): void;
  dispose(): void;
};
