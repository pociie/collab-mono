import {
  createDisplayPreferencesRequestMessage,
  createDisplayPreferencesResponseMessage,
  isDisplayBridgeMessage,
  type DisplayBridgeMessage,
} from '../domain/display-bridge/index.js';
import { sanitizeDisplayPrefs, type DisplayPrefsSnapshot } from '../domain/display-preferences/index.js';
import type { DisplaySystemPort } from '../application/ports/inbound/display-system-port.js';
import type { DisplayTarget } from '../application/ports/outbound/display-target-registry-port.js';
import { applyDisplayPreferences } from '../application/use-cases/manage-display-preferences/apply-display-preferences.js';
import { readDisplayPreferences } from '../application/use-cases/manage-display-preferences/read-display-preferences.js';
import { updateDisplayPreferences } from '../application/use-cases/manage-display-preferences/update-display-preferences.js';
import { publishDisplayPreferences } from '../application/use-cases/synchronize-display-preferences/publish-display-preferences.js';
import { receiveDisplayPreferences } from '../application/use-cases/synchronize-display-preferences/receive-display-preferences.js';
import { appendDisplayPreferencesToUrl } from '../application/use-cases/resolve-display-launch-context/append-display-preferences-to-url.js';
import { readDisplayPreferencesFromUrl } from '../application/use-cases/resolve-display-launch-context/read-display-preferences-from-url.js';
import {
  createPostMessageDisplayPort,
  createWindowDisplayTargetEndpoint,
} from '../adapters/inbound/post-message/post-message-display-listener.js';
import {
  createBrowserDisplayPreferenceStore,
  DISPLAY_PREF_STORAGE_KEY,
} from '../adapters/outbound/browser-storage/browser-display-preference-store.js';
import { createDocumentRootDisplayPort } from '../adapters/outbound/document-root/document-root-display-port.js';
import { createUrlDisplayPreferencesCodec } from '../adapters/outbound/url-search-params/url-display-preferences-codec.js';
import { createBrowserDisplayTargetRegistry } from '../adapters/outbound/window-targets/browser-display-target-registry.js';

export interface BrowserDisplayRuntimeOptions {
  storageKey?: string;
  search?: string;
  storage?: Storage | null;
  documentRoot?: HTMLElement | null;
  window?: Window | null;
  targets?: DisplayTarget[];
  listen?: boolean;
}

export function createBrowserDisplayRuntime(options: BrowserDisplayRuntimeOptions = {}): DisplaySystemPort {
  const browserWindow = options.window ?? (typeof window === 'undefined' ? null : window);
  const storage = createBrowserDisplayPreferenceStore(
    options.storage ?? browserWindow?.localStorage,
    options.storageKey ?? DISPLAY_PREF_STORAGE_KEY,
  );
  const documentDisplay = createDocumentRootDisplayPort(
    options.documentRoot ?? browserWindow?.document?.documentElement,
  );
  const messagePort = createPostMessageDisplayPort(browserWindow);
  const targets = createBrowserDisplayTargetRegistry(options.targets);
  const codec = createUrlDisplayPreferencesCodec();
  const searchPreferences = readDisplayPreferencesFromUrl(
    options.search ?? browserWindow?.location?.search ?? '',
    codec,
  );
  let preferences = sanitizeDisplayPrefs(searchPreferences ?? readDisplayPreferences(storage));
  const subscribers = new Set<(next: DisplayPrefsSnapshot) => void>();
  let stopBridge: (() => void) | null = null;

  function notify(next: DisplayPrefsSnapshot) {
    subscribers.forEach(listener => listener(next));
  }

  const runtime: DisplaySystemPort = {
    getPreferences() {
      return preferences;
    },
    setPreferences(nextPreferences, options = {}) {
      preferences = updateDisplayPreferences(preferences, nextPreferences, storage);
      applyDisplayPreferences(documentDisplay, preferences);
      notify(preferences);
      if (options.broadcast ?? true) {
        publishDisplayPreferences(targets, preferences);
      }
      return preferences;
    },
    applyPreferences(nextPreferences = preferences) {
      preferences = applyDisplayPreferences(documentDisplay, {
        ...preferences,
        ...nextPreferences,
      });
      return preferences;
    },
    savePreferences(nextPreferences) {
      preferences = updateDisplayPreferences(preferences, nextPreferences, storage);
      return preferences;
    },
    subscribe(listener) {
      subscribers.add(listener);
      return () => {
        subscribers.delete(listener);
      };
    },
    registerTarget(target) {
      return targets.register(target);
    },
    broadcastPreferences(nextPreferences = preferences) {
      publishDisplayPreferences(targets, sanitizeDisplayPrefs(nextPreferences));
    },
    appendPreferencesToUrl(url, nextPreferences = preferences) {
      return appendDisplayPreferencesToUrl(url, nextPreferences, codec);
    },
    handleBridgeMessage(message: DisplayBridgeMessage, event) {
      const receivedPreferences = receiveDisplayPreferences(message);
      if (receivedPreferences) {
        runtime.setPreferences(receivedPreferences, { broadcast: false });
        return;
      }

      if (message.type === 'display.preferences.request' && event?.source) {
        messagePort.post(
          event.source,
          createDisplayPreferencesResponseMessage(message.requestId, preferences),
          event.origin || '*',
        );
      }
    },
    startBridge() {
      if (stopBridge) return stopBridge;
      stopBridge = messagePort.listen(event => {
        if (!isDisplayBridgeMessage(event.data)) return;
        runtime.handleBridgeMessage(event.data, {
          source: event.source,
          origin: event.origin,
        });
      });
      return () => {
        stopBridge?.();
        stopBridge = null;
      };
    },
  };

  runtime.applyPreferences(preferences);
  storage.write(preferences);
  if (options.listen ?? true) runtime.startBridge();

  return runtime;
}

let browserDisplayRuntime: DisplaySystemPort | null = null;

export function getBrowserDisplayRuntime(options?: BrowserDisplayRuntimeOptions): DisplaySystemPort {
  if (!browserDisplayRuntime) {
    browserDisplayRuntime = createBrowserDisplayRuntime(options);
  }
  return browserDisplayRuntime;
}

export function createWindowDisplayTarget(
  id: string,
  target: Pick<Window, 'postMessage'> & { readonly closed?: boolean },
  origin?: string,
): DisplayTarget {
  return {
    id,
    endpoint: createWindowDisplayTargetEndpoint(target),
    origin,
  };
}

export function startDisplayPreferencesClient(options: {
  runtime?: DisplaySystemPort;
  window?: Window | null;
  requestInitialPreferences?: boolean;
  targetOrigin?: string;
} = {}): () => void {
  const browserWindow = options.window ?? (typeof window === 'undefined' ? null : window);
  const runtime = options.runtime ?? getBrowserDisplayRuntime({ window: browserWindow });
  const stopBridge = runtime.startBridge();

  if (options.requestInitialPreferences ?? true) {
    const request = createDisplayPreferencesRequestMessage(`display-prefs-${Date.now()}`);
    const targetOrigin = options.targetOrigin ?? '*';
    const targets = [
      browserWindow?.opener,
      browserWindow?.parent && browserWindow.parent !== browserWindow ? browserWindow.parent : null,
    ].filter((target): target is Window => Boolean(target && 'postMessage' in target));

    targets.forEach(target => {
      target.postMessage(request, targetOrigin);
    });
  }

  return stopBridge;
}
