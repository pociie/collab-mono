import type { DisplaySystemPort } from '../application/ports/inbound/display-system-port.js';
import type { DisplayPrefsSnapshot } from '../domain/display-preferences/index.js';
import {
  createDisplayPreferencesChangedMessage,
  createDisplayPreferencesResponseMessage,
  isDisplayBridgeMessage,
} from '../domain/display-bridge/index.js';
import { createWindowDisplayTarget } from './browser-display-runtime.js';

export type DisplayFrameHostBridgeOptions = {
  id: string;
  frame: HTMLIFrameElement | null | undefined;
  runtime: DisplaySystemPort;
  origin?: string;
  window?: Window | null;
  retryCount?: number;
  retryIntervalMs?: number;
};

export function startDisplayFrameHostBridge(options: DisplayFrameHostBridgeOptions): () => void {
  const browserWindow = options.window ?? (typeof window === 'undefined' ? null : window);
  const frame = options.frame;
  if (!browserWindow || !frame) return () => {};

  let frameLoaded = false;
  let unregisterTarget: (() => void) | null = null;
  let stopped = false;
  let retryAttempts = 0;
  let retryTimer: number | undefined;

  const maxRetryCount = options.retryCount ?? 8;
  const retryIntervalMs = options.retryIntervalMs ?? 250;

  const registerFrameTarget = () => {
    const target = frame.contentWindow;
    if (!target) return;
    unregisterTarget?.();
    unregisterTarget = options.runtime.registerTarget(
      createWindowDisplayTarget(options.id, target, resolveTargetOrigin(frame, options.origin, frameLoaded)),
    );
  };

  const postPreferences = (preferences: DisplayPrefsSnapshot = options.runtime.getPreferences()) => {
    const target = frame.contentWindow;
    if (!target) return;
    target.postMessage(
      createDisplayPreferencesChangedMessage(preferences),
      resolveTargetOrigin(frame, options.origin, frameLoaded),
    );
  };

  const syncFrame = () => {
    if (stopped) return;
    registerFrameTarget();
    postPreferences();
  };

  const onLoad = () => {
    frameLoaded = true;
    retryAttempts = 0;
    syncFrame();
  };

  const onMessage = (event: MessageEvent<unknown>) => {
    if (event.source !== frame.contentWindow || !isDisplayBridgeMessage(event.data)) return;
    registerFrameTarget();

    if (event.data.type === 'display.preferences.request') {
      frame.contentWindow?.postMessage(
        createDisplayPreferencesResponseMessage(event.data.requestId, options.runtime.getPreferences()),
        resolveTargetOrigin(frame, options.origin, true),
      );
      return;
    }

    options.runtime.handleBridgeMessage(event.data);
  };

  const unsubscribe = options.runtime.subscribe(preferences => {
    postPreferences(preferences);
  });

  const retrySync = () => {
    if (stopped || retryAttempts >= maxRetryCount) {
      if (retryTimer !== undefined) browserWindow.clearInterval(retryTimer);
      retryTimer = undefined;
      return;
    }
    retryAttempts += 1;
    syncFrame();
  };

  frame.addEventListener('load', onLoad);
  browserWindow.addEventListener('message', onMessage);
  syncFrame();
  retryTimer = browserWindow.setInterval(retrySync, retryIntervalMs);

  return () => {
    stopped = true;
    if (retryTimer !== undefined) browserWindow.clearInterval(retryTimer);
    retryTimer = undefined;
    unregisterTarget?.();
    unregisterTarget = null;
    unsubscribe();
    frame.removeEventListener('load', onLoad);
    browserWindow.removeEventListener('message', onMessage);
  };
}

function resolveTargetOrigin(
  frame: HTMLIFrameElement,
  explicitOrigin: string | undefined,
  frameLoaded: boolean,
) {
  if (!frameLoaded) return '*';
  if (explicitOrigin) return explicitOrigin;

  const src = frame.getAttribute('src');
  if (!src) return '*';

  try {
    return new URL(src, frame.ownerDocument.defaultView?.location.href).origin;
  } catch {
    return '*';
  }
}
