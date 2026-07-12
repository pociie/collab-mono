import type { DesignPreviewHostEvent } from '../../../domain/preview-protocol/index.js';

export type PreviewEventPublisherPort = {
  publish(event: DesignPreviewHostEvent): void;
};
