import { afterEach, describe, expect, it, vi } from 'vitest';
import { DESIGN_PREVIEW_PROTOCOL } from '../../../domain/preview-protocol/index.js';
import { createPreviewHostUrl, sendPreviewRequestToFrame } from './post-message-client.js';

function installWindowMock() {
  const listeners = new Set<(event: MessageEvent<unknown>) => void>();
  const windowMock = {
    setTimeout,
    clearTimeout,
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
  vi.stubGlobal('window', windowMock);
  return windowMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('postMessage preview client adapter', () => {
  it('adds the preview host flag and optional design editor origins', () => {
    const url = createPreviewHostUrl('http://127.0.0.1:5176/path?foo=bar', {
      allowedOrigins: ['http://127.0.0.1:5192'],
    });

    expect(url).toBe('http://127.0.0.1:5176/path?foo=bar&designPreviewHost=1&designEditorOrigins=http%3A%2F%2F127.0.0.1%3A5192');
  });

  it('supports the legacy string flag option', () => {
    expect(createPreviewHostUrl('http://app.local', 'preview')).toBe('http://app.local/?preview=1');
  });

  it('resolves matching preview responses from the iframe origin', async () => {
    const windowMock = installWindowMock();
    const request = {
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'handshake',
      requestId: 'request-1',
      appId: 'app',
    } as const;
    const iframe = {
      src: 'http://preview.local/page',
      contentWindow: {
        postMessage: vi.fn(),
      },
    } as unknown as HTMLIFrameElement;

    const responsePromise = sendPreviewRequestToFrame(iframe, request, { timeoutMs: 50 });
    windowMock.dispatch(new MessageEvent('message', {
      origin: 'http://other.local',
      data: {
        protocol: DESIGN_PREVIEW_PROTOCOL,
        kind: 'response',
        requestId: 'request-1',
        responseTo: 'handshake',
        ok: true,
      },
    }));
    windowMock.dispatch(new MessageEvent('message', {
      origin: 'http://preview.local',
      data: {
        protocol: DESIGN_PREVIEW_PROTOCOL,
        kind: 'response',
        requestId: 'request-1',
        responseTo: 'handshake',
        ok: true,
      },
    }));

    await expect(responsePromise).resolves.toMatchObject({ requestId: 'request-1', ok: true });
    expect(iframe.contentWindow?.postMessage).toHaveBeenCalledWith(request, 'http://preview.local');
    expect(windowMock.removeEventListener).toHaveBeenCalledTimes(1);
  });

  it('rejects when the preview iframe is not ready', async () => {
    await expect(sendPreviewRequestToFrame({
      src: 'http://preview.local',
      contentWindow: null,
    } as HTMLIFrameElement, {
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'handshake',
      requestId: 'request-1',
      appId: 'app',
    })).rejects.toThrow('Preview iframe is not ready.');
  });
});
