import type { ToolRuntimePort } from '../application/ports/inbound/tool-runtime-port.js';
import type { PresetToolAction, PresetToolCardEntry } from '../read-model.js';
import type { RuntimeEnvRecord } from '../adapters/outbound/runtime-env/static-runtime-env.js';
import type { ToolBindingStorePort } from '../application/ports/outbound/tool-binding-store-port.js';
import type { ToolSettingsStorePort } from '../application/ports/outbound/tool-settings-store-port.js';
import type { ToolSurfaceHealthPort } from '../application/ports/outbound/tool-surface-health-port.js';
import type { ToolRegistryPort } from '../application/ports/outbound/tool-registry-port.js';
import type { ToolSessionRegistryPort, ToolRuntimeTarget } from '../application/ports/outbound/tool-session-registry-port.js';
import { createWindowDisplayTarget } from '@collab/app-display-system/composition';
import {
  serviceSummary,
  serviceTone,
  toPresetToolEntry,
  toPresetToolServiceDependencyEntry,
} from '../adapters/inbound/react-preset/preset-tool-view-model.js';
import { createDefaultToolSettingsSnapshot } from '../application/use-cases/create-tool-settings-snapshot/create-tool-settings-snapshot.js';
import { describeToolSurfaceAdapters } from '../application/use-cases/describe-tool-surface-adapters/describe-tool-surface-adapters.js';
import { createBrowserToolBindingStore } from '../adapters/outbound/browser-binding-store/browser-tool-binding-store.js';
import { createBrowserToolSettingsStore } from '../adapters/outbound/browser-settings-store/browser-tool-settings-store.js';
import { createBrowserToolSessionRegistry } from '../adapters/outbound/browser-session-registry/browser-tool-session-registry.js';
import { createBrowserSurfaceHealthPort } from '../adapters/outbound/browser-launch/browser-surface-health.js';
import { createGeneratedToolRegistry } from '../adapters/outbound/generated-registry/generated-tool-registry.js';
import { createStaticRuntimeEnv } from '../adapters/outbound/runtime-env/static-runtime-env.js';
import { GENERATED_TOOL_MANIFEST_BUNDLE } from '../generated/tool-registry.generated.js';
import { checkToolSurfaceHealth } from '../application/use-cases/check-tool-surface-health/check-tool-surface-health.js';
import { listToolCatalog } from '../application/use-cases/list-tool-catalog/list-tool-catalog.js';
import { resolveToolLaunch } from '../application/use-cases/resolve-tool-launch/resolve-tool-launch.js';
import { resolveToolServiceReadiness } from '../application/use-cases/resolve-tool-service-readiness/resolve-tool-service-readiness.js';
import { createToolRuntimeSession } from '../domain/tool-session/index.js';
import { decodeToolSettingsSnapshot, encodeToolSettingsSnapshot } from '../domain/tool-settings/index.js';
import {
  createToolRuntimeGoodbyeMessage,
  createToolRuntimeHelloMessage,
  isToolRuntimeBridgeMessage,
} from '../domain/tool-bridge/index.js';

export type BrowserDesignToolingOptions = {
  env: RuntimeEnvRecord;
  registry?: ToolRegistryPort;
  bindingStore?: ToolBindingStorePort;
  settingsStore?: ToolSettingsStorePort;
  sessionRegistry?: ToolSessionRegistryPort;
  surfaceHealth?: ToolSurfaceHealthPort;
};

export function createBrowserToolRuntime(options: BrowserDesignToolingOptions): ToolRuntimePort {
  const registry = options.registry ?? createGeneratedToolRegistry();
  const env = createStaticRuntimeEnv(options.env);
  const bindingStore = options.bindingStore ?? createBrowserToolBindingStore({
    initialBindings: GENERATED_TOOL_MANIFEST_BUNDLE.bindings?.bindings,
  });
  const settingsStore = options.settingsStore ?? createBrowserToolSettingsStore({
    initialSettings: GENERATED_TOOL_MANIFEST_BUNDLE.settings?.settings,
  });
  const sessionRegistry = options.sessionRegistry ?? createBrowserToolSessionRegistry();
  const surfaceHealth = options.surfaceHealth ?? createBrowserSurfaceHealthPort();

  return {
    listToolCatalog() {
      return listToolCatalog(registry, env);
    },
    listPresetToolEntries() {
      return listToolCatalog(registry, env).map(toPresetToolEntry);
    },
    listPresetToolCards() {
      return registry.listTools().map((tool): PresetToolCardEntry => {
        const bindings = bindingStore.listBindings().filter(binding => binding.toolId === tool.id);
        const activeBinding = bindings.find(binding => binding.enabled) ?? bindings[0];
        const surface = activeBinding?.surfaceId
          ? registry.listSurfaces().find(candidate => candidate.id === activeBinding.surfaceId)
          : undefined;
        const settings = activeBinding
          ? settingsStore.readSettings({ toolId: tool.id, surfaceId: surface?.id })
          : null;
        const launch = activeBinding
          ? resolveToolLaunch(tool, surface, env, settings)
          : undefined;
        const serviceDependencies = resolveToolServiceReadiness(
          tool,
          surface,
          env,
          settings,
        ).map(toPresetToolServiceDependencyEntry);
        const installStatus = !activeBinding
          ? 'not-installed'
          : !activeBinding.enabled
            ? 'disabled'
            : !launch?.url || launch.requiredInterfaces.some(item => item.status !== 'ready')
              ? 'needs-configuration'
              : 'installed';
        const actions: PresetToolAction[] = installStatus === 'not-installed'
          ? [{ id: `install-${tool.id}`, label: '도구 설치', external: false, disabled: false }]
          : installStatus === 'disabled'
            ? [
              { id: `enable-${tool.id}`, label: '활성화', external: false, disabled: false },
              { id: `remove-${tool.id}`, label: '제거', external: false, disabled: false },
            ]
          : [
            {
              id: `open-${tool.id}`,
              label: '도구 열기',
              url: launch?.url,
              external: true,
              disabled: !launch?.url || launch.requiredInterfaces.some(item => item.status !== 'ready') || !activeBinding.enabled,
            },
            { id: `disable-${tool.id}`, label: '비활성화', external: false, disabled: !activeBinding.enabled },
            { id: `remove-${tool.id}`, label: '제거', external: false, disabled: false },
          ];

        return {
          id: tool.id,
          label: tool.label,
          description: tool.description,
          author: tool.author,
          version: tool.version,
          service: tool.service,
          accent: tool.accentToken,
          keywords: tool.keywords,
          installStatus,
          linkedApplications: bindings.flatMap(binding => {
            const linkedSurface = registry.listSurfaces().find(candidate => candidate.id === binding.surfaceId);
            if (!linkedSurface) return [];
            return [{
              surfaceId: linkedSurface.id,
              label: linkedSurface.label,
              service: linkedSurface.service,
              enabled: binding.enabled,
              adapterLabels: describeToolSurfaceAdapters(tool, linkedSurface),
            }];
          }),
          serviceDependencies,
          serviceSummary: serviceSummary(serviceDependencies),
          serviceTone: serviceTone(serviceDependencies),
          actions,
        };
      });
    },
    listToolBindings() {
      return bindingStore.listBindings();
    },
    listRunningToolSessions() {
      return sessionRegistry.listSessions();
    },
    saveToolBinding(binding) {
      bindingStore.saveBinding(binding);
    },
    deleteToolBinding(input) {
      bindingStore.deleteBinding(input);
    },
    installTool(input) {
      const tool = registry.listTools().find(candidate => candidate.id === input.toolId);
      if (!tool) throw new Error(`Unknown tool: ${input.toolId}`);
      const surface = input.surfaceId
        ? registry.listSurfaces().find(candidate => candidate.id === input.surfaceId)
        : tool.requiredInterfaces.length === 0
          ? undefined
          : registry.listSurfaces().find(candidate => (
          resolveToolLaunch(tool, candidate, env, null).requiredInterfaces.every(item => item.status !== 'unsupported')
        ));
      if (tool.requiredInterfaces.length > 0 && !surface) throw new Error(`No compatible surface for tool: ${input.toolId}`);
      const existingSettings = settingsStore.readSettings({ toolId: tool.id, surfaceId: surface?.id });
      const snapshot = existingSettings ?? createDefaultToolSettingsSnapshot(tool, surface);
      bindingStore.saveBinding({
        id: `${tool.id}--${surface?.id ?? 'global'}`,
        toolId: tool.id,
        surfaceId: surface?.id,
        enabled: true,
        launchOverrides: {
          toolBaseUrl: snapshot.launch.toolBaseUrl,
          surfaceUrl: snapshot.launch.previewUrl,
        },
      });
      settingsStore.saveSettings(snapshot);
      return snapshot;
    },
    disableTool(input) {
      const binding = bindingStore.listBindings().find(candidate => (
        candidate.toolId === input.toolId && candidate.surfaceId === input.surfaceId
      ));
      if (!binding) return;
      bindingStore.saveBinding({ ...binding, enabled: false });
    },
    removeTool(input) {
      bindingStore.deleteBinding(input);
      settingsStore.clearSettings(input);
    },
    readToolSettings(identity) {
      return settingsStore.readSettings(identity);
    },
    saveToolSettings(snapshot) {
      settingsStore.saveSettings(snapshot);
    },
    clearToolSettings(identity) {
      settingsStore.clearSettings(identity);
    },
    resolveToolLaunch(input) {
      const tool = registry.listTools().find(candidate => candidate.id === input.toolId);
      if (!tool) throw new Error(`Unknown tool: ${input.toolId}`);
      const surface = input.surfaceId
        ? registry.listSurfaces().find(candidate => candidate.id === input.surfaceId)
        : undefined;
      const settings = input.settings ?? settingsStore.readSettings({ toolId: tool.id, surfaceId: surface?.id });
      return resolveToolLaunch(tool, surface, env, settings);
    },
    openTool(input) {
      const tool = registry.listTools().find(candidate => candidate.id === input.toolId);
      if (!tool) throw new Error(`Unknown tool: ${input.toolId}`);
      const surface = input.surfaceId
        ? registry.listSurfaces().find(candidate => candidate.id === input.surfaceId)
        : undefined;
      const settings = settingsStore.readSettings({ toolId: tool.id, surfaceId: surface?.id })
        ?? createDefaultToolSettingsSnapshot(tool, surface);
      const launch = resolveToolLaunch(tool, surface, env, settings);
      if (!launch.url) return null;

      settingsStore.saveSettings(settings);
      const url = new URL(launch.url);
      url.searchParams.set('toolSettings', encodeToolSettingsSnapshot(settings));
      appendDisplayPreferencesToToolUrl(url, input.displayRuntime);

      const popup = openBrowserWindow(url.toString());
      if (!popup) return null;

      return registerTarget({
        toolId: tool.id,
        surfaceId: surface?.id,
        target: popup,
        origin: url.origin,
        displayRuntime: input.displayRuntime,
        source: 'preset-open',
      });
    },
    registerToolTarget(input) {
      return registerTarget(input);
    },
    synchronizeDisplayPreferences(input) {
      input.displayRuntime.broadcastPreferences();
    },
    startToolRuntimeBridge(input) {
      const bridgeWindow = input.window ?? (typeof window === 'undefined' ? null : window);
      if (!bridgeWindow) return () => {};

      const onMessage = (event: MessageEvent<unknown>) => {
        if (!isToolRuntimeBridgeMessage(event.data)) return;
        const message = event.data;
        if (message.type === 'tool.runtime.goodbye') {
          if (message.sessionId) sessionRegistry.unregister(message.sessionId);
          return;
        }
        if (!event.source || !('postMessage' in event.source)) return;
        const binding = bindingStore.listBindings().find(candidate => (
          candidate.toolId === message.toolId
          && candidate.surfaceId === message.surfaceId
          && candidate.enabled
        ));
        if (!binding) return;
        registerTarget({
          sessionId: message.sessionId,
          toolId: message.toolId,
          surfaceId: message.surfaceId,
          target: event.source as ToolRuntimeTarget,
          origin: event.origin || '*',
          displayRuntime: input.displayRuntime,
          source: 'tool-handshake',
        });
      };

      bridgeWindow.addEventListener('message', onMessage);
      return () => {
        bridgeWindow.removeEventListener('message', onMessage);
      };
    },
    async checkToolSurface(input) {
      const tool = registry.listTools().find(candidate => candidate.id === input.toolId);
      if (!tool) throw new Error(`Unknown tool: ${input.toolId}`);
      const surface = registry.listSurfaces().find(candidate => candidate.id === input.surfaceId);
      return checkToolSurfaceHealth(tool, surface, env, surfaceHealth);
    },
  };

  function registerTarget(input: {
    sessionId?: string;
    toolId: string;
    surfaceId?: string;
    target: ToolRuntimeTarget;
    origin: string;
    displayRuntime: Parameters<ToolRuntimePort['registerToolTarget']>[0]['displayRuntime'];
    source: Parameters<ToolRuntimePort['registerToolTarget']>[0]['source'];
  }) {
    const session = createToolRuntimeSession({
      id: input.sessionId,
      toolId: input.toolId,
      surfaceId: input.surfaceId,
      origin: input.origin,
      source: input.source,
    });
    sessionRegistry.register({
      session,
      target: input.target,
    });
    input.displayRuntime.registerTarget(createWindowDisplayTarget(session.id, input.target, input.origin));
    input.displayRuntime.broadcastPreferences();
    return session;
  }
}

export const createBrowserDesignTooling = createBrowserToolRuntime;

function appendDisplayPreferencesToToolUrl(
  url: URL,
  displayRuntime: Parameters<ToolRuntimePort['openTool']>[0]['displayRuntime'],
) {
  const previewUrl = url.searchParams.get('previewUrl');
  try {
    const nextUrl = new URL(displayRuntime.appendPreferencesToUrl(url));
    url.search = nextUrl.search;
  } catch {
    // Keep the original tool URL when preference query serialization fails.
  }

  if (!previewUrl) return;

  try {
    url.searchParams.set('previewUrl', displayRuntime.appendPreferencesToUrl(previewUrl));
  } catch {
    // Preview targets that are not valid URLs are left untouched.
  }
}

function openBrowserWindow(url: string): ToolRuntimeTarget | null {
  if (typeof window === 'undefined') return null;
  return window.open(url, '_blank');
}

export function startToolRuntimeHandshake(options: {
  toolId: string;
  surfaceId?: string;
  window?: Window | null;
  targetOrigin?: string;
}): () => void {
  const browserWindow = options.window ?? (typeof window === 'undefined' ? null : window);
  if (!browserWindow) return () => {};

  const toolSettings = decodeToolSettingsSnapshot(
    new URLSearchParams(browserWindow.location.search).get('toolSettings'),
  );
  const surfaceId = options.surfaceId ?? toolSettings?.surfaceId;
  const sessionId = `${options.toolId}--${surfaceId ?? 'global'}--${Date.now()}`;
  const hello = createToolRuntimeHelloMessage({
    toolId: options.toolId,
    surfaceId,
    sessionId,
  });
  const goodbye = createToolRuntimeGoodbyeMessage({
    toolId: options.toolId,
    surfaceId,
    sessionId,
  });
  const targetOrigin = options.targetOrigin ?? '*';
  const targets = [
    browserWindow.opener,
    browserWindow.parent && browserWindow.parent !== browserWindow ? browserWindow.parent : null,
  ].filter((target): target is Window => Boolean(target && 'postMessage' in target));

  const sendHello = () => {
    targets.forEach(target => {
      target.postMessage(hello, targetOrigin);
    });
  };

  sendHello();
  let helloAttempts = 1;
  let helloRetryTimer: number | undefined;
  if (targets.length > 0) {
    helloRetryTimer = browserWindow.setInterval(() => {
      helloAttempts += 1;
      sendHello();
      if (helloAttempts >= 8) {
        browserWindow.clearInterval(helloRetryTimer);
      }
    }, 500);
  }

  const onBeforeUnload = () => {
    targets.forEach(target => {
      target.postMessage(goodbye, targetOrigin);
    });
  };
  browserWindow.addEventListener('beforeunload', onBeforeUnload);

  return () => {
    if (helloRetryTimer !== undefined) {
      browserWindow.clearInterval(helloRetryTimer);
    }
    browserWindow.removeEventListener('beforeunload', onBeforeUnload);
    onBeforeUnload();
  };
}
