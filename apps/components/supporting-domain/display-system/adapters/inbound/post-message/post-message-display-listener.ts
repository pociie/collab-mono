import type {
  DisplayMessageEvent,
  DisplayMessagePort,
} from '../../../application/ports/outbound/display-message-port.js';
import type { DisplayTargetEndpoint } from '../../../application/ports/outbound/display-target-registry-port.js';
import type { DisplayBridgeMessage } from '../../../domain/display-bridge/index.js';

export function createWindowDisplayTargetEndpoint(
  target: Pick<Window, 'postMessage'> & { readonly closed?: boolean },
): DisplayTargetEndpoint {
  return {
    post(message, targetOrigin = '*') {
      target.postMessage(message, targetOrigin);
    },
    isClosed() {
      return target.closed ?? false;
    },
  };
}

export function createPostMessageDisplayPort(targetWindow: Window | null | undefined): DisplayMessagePort {
  return {
    listen(listener) {
      if (!targetWindow) return () => {};

      const onMessage = (event: MessageEvent<unknown>) => {
        listener({
          data: event.data,
          origin: event.origin,
          source: event.source && 'postMessage' in event.source
            ? createWindowDisplayTargetEndpoint(event.source as Pick<Window, 'postMessage'> & { readonly closed?: boolean })
            : null,
        } satisfies DisplayMessageEvent);
      };

      targetWindow.addEventListener('message', onMessage);
      return () => {
        targetWindow.removeEventListener('message', onMessage);
      };
    },
    post(target: DisplayTargetEndpoint, message: DisplayBridgeMessage, targetOrigin = '*') {
      target.post(message, targetOrigin);
    },
  };
}
