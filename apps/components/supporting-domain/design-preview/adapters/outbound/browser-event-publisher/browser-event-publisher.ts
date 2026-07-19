import type { DesignPreviewHostEvent } from '../../../domain/preview-protocol/index.js';
import type { PreviewEventPublisherPort } from '../../../application/ports/outbound/preview-event-publisher-port.js';

export type BrowserPreviewEventPublisherOptions = {
  target?: Window | null;
  targetOrigin?: string;
};

export function createBrowserEventPublisher(options: BrowserPreviewEventPublisherOptions = {}): PreviewEventPublisherPort {
  return {
    publish(event: DesignPreviewHostEvent) {
      const target = options.target ?? window.parent;
      target?.postMessage(event, options.targetOrigin ?? '*');
    },
  };
}
