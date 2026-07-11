import { describe, expect, it, vi } from 'vitest';
import { createHandshakeRequest } from '../../../application/use-cases/create-preview-request/create-preview-request.js';
import { installPostMessagePreviewHost } from './post-message-host.js';

function messageTarget() {
  const listeners = new Set<(event: MessageEvent<unknown>) => void>();
  return {
    addEventListener: vi.fn((_event: string, listener: EventListenerOrEventListenerObject) => {
      listeners.add(listener as (event: MessageEvent<unknown>) => void);
    }),
    removeEventListener: vi.fn((_event: string, listener: EventListenerOrEventListenerObject) => {
      listeners.delete(listener as (event: MessageEvent<unknown>) => void);
    }),
    dispatch(event: MessageEvent<unknown>) {
      listeners.forEach(listener => listener(event));
    },
  };
}

describe('postMessage preview host adapter', () => {
  it('forwards allowed design preview requests', () => {
    const targetWindow = messageTarget();
    const handleRequest = vi.fn();
    const host = installPostMessagePreviewHost({
      originPolicy: { allows: origin => origin === 'http://tool.local' },
      handleRequest,
      targetWindow: targetWindow as unknown as Window,
    });

    targetWindow.dispatch(new MessageEvent('message', {
      origin: 'http://tool.local',
      data: createHandshakeRequest('app'),
    }));

    expect(handleRequest).toHaveBeenCalledTimes(1);
    expect(handleRequest.mock.calls[0]?.[0].request.kind).toBe('handshake');

    host.dispose();
    expect(targetWindow.removeEventListener).toHaveBeenCalledTimes(1);
  });

  it('ignores disallowed origins and non-preview messages', () => {
    const targetWindow = messageTarget();
    const handleRequest = vi.fn();
    installPostMessagePreviewHost({
      originPolicy: { allows: () => false },
      handleRequest,
      targetWindow: targetWindow as unknown as Window,
    });

    targetWindow.dispatch(new MessageEvent('message', {
      origin: 'http://blocked.local',
      data: createHandshakeRequest('app'),
    }));
    targetWindow.dispatch(new MessageEvent('message', {
      origin: 'http://blocked.local',
      data: { kind: 'handshake' },
    }));

    expect(handleRequest).not.toHaveBeenCalled();
  });
});
