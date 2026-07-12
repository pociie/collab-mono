import { isDesignPreviewRequest, type DesignPreviewRequest } from '../../../domain/preview-protocol/index.js';
import type { PreviewOriginPolicyPort } from '../../../application/ports/outbound/preview-origin-policy-port.js';

export type PostMessagePreviewHostOptions = {
  originPolicy: PreviewOriginPolicyPort;
  handleRequest(input: {
    request: DesignPreviewRequest;
    origin: string;
    source: MessageEventSource | null;
  }): void;
  targetWindow?: Window;
};

export type InstalledPostMessagePreviewHost = {
  dispose(): void;
};

export function installPostMessagePreviewHost(
  options: PostMessagePreviewHostOptions,
): InstalledPostMessagePreviewHost {
  const targetWindow = options.targetWindow ?? window;

  const listener = (event: MessageEvent<unknown>) => {
    if (!options.originPolicy.allows(event.origin)) return;
    if (!isDesignPreviewRequest(event.data)) return;
    options.handleRequest({
      request: event.data,
      origin: event.origin,
      source: event.source,
    });
  };

  targetWindow.addEventListener('message', listener);

  return {
    dispose() {
      targetWindow.removeEventListener('message', listener);
    },
  };
}
