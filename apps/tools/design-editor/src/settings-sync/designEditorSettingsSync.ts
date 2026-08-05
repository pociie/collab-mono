import {
  TOOL_SETTINGS_BRIDGE_PROTOCOL,
  createToolSettingsSnapshot,
  decodeToolSettingsSnapshot,
  isToolSettingsBridgeMessage,
  type ToolSettingsSnapshot,
} from '@collab/app-tool-runtime';
import type { DesignPropertyValues } from '../settings-model/designPropertyTypes';
import type { PreviewInteractionMode } from '../preview/previewMessages';

export type DesignEditorSettingsState = {
  toolId: string;
  surfaceId?: string;
  appId: string;
  launch: ToolSettingsSnapshot['launch'];
  selectedNodeId: string;
  selectedTargetId?: string;
  selectedSelector?: string;
  viewportId?: string;
  interactionMode?: PreviewInteractionMode;
  designEditorImage?: ToolSettingsSnapshot['designEditorImage'];
  designValues: Record<
    string,
    {
      nodeId: string;
      targetId?: string;
      selector?: string;
      propertyValues: DesignPropertyValues;
    }
  >;
};

export type DesignEditorSettingsApplyHandler = (snapshot: ToolSettingsSnapshot) => void;

export function currentDesignEditorLauncherOrigin(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = new URL(window.location.href).searchParams.get('launcherOrigin');
    if (!raw) return undefined;
    const origin = new URL(raw).origin;
    return origin === raw && origin !== window.location.origin ? origin : undefined;
  } catch {
    return undefined;
  }
}

export function readInitialToolSettingsFromUrl() {
  if (typeof window === 'undefined') return null;
  return decodeToolSettingsSnapshot(
    new URLSearchParams(window.location.search).get('toolSettings'),
  );
}

export function createDesignEditorSettingsSnapshot(
  state: DesignEditorSettingsState,
): ToolSettingsSnapshot {
  return createToolSettingsSnapshot({
    toolId: state.toolId,
    surfaceId: state.surfaceId,
    appId: state.appId,
    launch: state.launch,
    designEditor: {
      selectedNodeId: state.selectedNodeId || null,
      selectedTargetId: state.selectedTargetId ?? null,
      selectedSelector: state.selectedSelector ?? null,
      viewportId: state.viewportId ?? null,
      interactionMode: state.interactionMode ?? null,
    },
    designEditorImage: state.designEditorImage,
    designValues: Object.fromEntries(
      Object.entries(state.designValues).map(([key, value]) => [
        key,
        {
          nodeId: value.nodeId,
          targetId: value.targetId,
          selector: value.selector,
          propertyValues: value.propertyValues,
          updatedAt: new Date().toISOString(),
        },
      ]),
    ),
  });
}

export function postDesignEditorSettingsChanged(snapshot: ToolSettingsSnapshot) {
  if (typeof window === 'undefined' || !window.opener) return;
  const launcherOrigin = currentDesignEditorLauncherOrigin();
  if (!launcherOrigin) return;
  window.opener.postMessage(
    {
      protocol: TOOL_SETTINGS_BRIDGE_PROTOCOL,
      type: 'settings.changed',
      snapshot,
    },
    launcherOrigin,
  );
}

export function installDesignEditorSettingsBridge(options: {
  getSnapshot(): ToolSettingsSnapshot;
  applySnapshot: DesignEditorSettingsApplyHandler;
}) {
  if (typeof window === 'undefined') return () => undefined;

  const onMessage = (event: MessageEvent<unknown>) => {
    const launcherOrigin = currentDesignEditorLauncherOrigin();
    if (!launcherOrigin || event.origin !== launcherOrigin || event.source !== window.opener)
      return;
    if (!isToolSettingsBridgeMessage(event.data)) return;
    if (event.data.type === 'settings.read') {
      event.source?.postMessage(
        {
          protocol: TOOL_SETTINGS_BRIDGE_PROTOCOL,
          type: 'settings.response',
          snapshot: options.getSnapshot(),
        },
        { targetOrigin: launcherOrigin },
      );
      return;
    }
    if (event.data.type === 'settings.write') {
      options.applySnapshot(event.data.snapshot);
      event.source?.postMessage(
        {
          protocol: TOOL_SETTINGS_BRIDGE_PROTOCOL,
          type: 'settings.response',
          snapshot: options.getSnapshot(),
        },
        { targetOrigin: launcherOrigin },
      );
    }
  };

  window.addEventListener('message', onMessage);
  return () => {
    window.removeEventListener('message', onMessage);
  };
}
