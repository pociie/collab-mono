'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
  encodeToolSettingsSnapshot,
  isToolSettingsBridgeMessage,
  type ToolLaunchProvisioningGrant,
  type ToolSettingsSnapshot,
} from '@collab/app-tool-runtime';
import type { DisplaySystemPort } from '@collab/app-display-system/inbound';
import { useDisplaySystem } from '@collab/app-display-system/react';
import { presetTooling } from '../panels/tools/presetTooling';
import { httpJson } from '@/application/http/http-client.js';
import { usePresetStore } from '../store/preset-store';

type PresetToolRuntimeContextValue = {
  version: number;
  displayRuntime: DisplaySystemPort;
  refreshTooling: () => void;
  installTool: (input: { toolId: string; surfaceId?: string }) => void;
  openTool: (input: { toolId: string; surfaceId?: string }) => void;
  disableTool: (input: { toolId: string; surfaceId?: string }) => void;
  removeTool: (input: { toolId: string; surfaceId?: string }) => void;
  saveToolSettings: (snapshot: ToolSettingsSnapshot) => void;
};

const PresetToolRuntimeContext = createContext<PresetToolRuntimeContextValue | null>(null);
let activeDesignEditorPopup: Window | null = null;

export function PresetToolRuntimeProvider({ children }: { children: ReactNode }) {
  const { runtime } = useDisplaySystem();
  const [version, setVersion] = useState(0);

  const refreshTooling = useCallback(() => {
    setVersion(current => current + 1);
  }, []);

  useEffect(() => {
    const stopToolBridge = presetTooling.startToolRuntimeBridge({ displayRuntime: runtime });
    const stopPreferenceSync = runtime.subscribe(() => {
      presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });
    });

    const onMessage = (event: MessageEvent<unknown>) => {
      if (!isToolSettingsBridgeMessage(event.data)) return;
      if (event.data.type !== 'settings.changed' && event.data.type !== 'settings.response') return;
      const snapshot = event.data.snapshot;
      if (!snapshot) return;
      presetTooling.saveToolSettings(snapshot);
      refreshTooling();
      presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });
    };

    window.addEventListener('message', onMessage);
    presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });

    return () => {
      stopToolBridge();
      stopPreferenceSync();
      window.removeEventListener('message', onMessage);
    };
  }, [refreshTooling, runtime]);

  const value = useMemo<PresetToolRuntimeContextValue>(
    () => ({
      version,
      displayRuntime: runtime,
      refreshTooling,
      installTool(input) {
        presetTooling.installTool(input);
        refreshTooling();
        presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });
      },
      openTool(input) {
        if (input.toolId === 'design-editor') {
          void openProvisionedDesignEditor({
            ...input,
            displayRuntime: runtime,
          })
            .catch(() => undefined)
            .finally(refreshTooling);
          return;
        }
        presetTooling.openTool({
          ...input,
          displayRuntime: runtime,
        });
        refreshTooling();
      },
      disableTool(input) {
        presetTooling.disableTool(input);
        refreshTooling();
      },
      removeTool(input) {
        presetTooling.removeTool(input);
        refreshTooling();
      },
      saveToolSettings(snapshot) {
        presetTooling.saveToolSettings(snapshot);
        refreshTooling();
        presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });
      },
    }),
    [refreshTooling, runtime, version],
  );

  return (
    <PresetToolRuntimeContext.Provider value={value}>{children}</PresetToolRuntimeContext.Provider>
  );
}

async function openProvisionedDesignEditor(input: {
  toolId: string;
  surfaceId?: string;
  displayRuntime: DisplaySystemPort;
}) {
  if (activeDesignEditorPopup && !activeDesignEditorPopup.closed) {
    activeDesignEditorPopup.focus();
    return;
  }
  const popup = window.open('about:blank', '_blank');
  if (!popup) throw new Error('Design Editor popup을 열 수 없습니다.');
  activeDesignEditorPopup = popup;

  try {
    let settings = presetTooling.readToolSettings(input) ?? presetTooling.installTool(input);
    const modelAuth = usePresetStore.getState().modelAuth;
    if (settings.designEditorText) {
      const configured = settings.designEditorText;
      const currentConnection = Object.entries(modelAuth).find(
        ([providerId, connection]) =>
          providerId === configured.providerId &&
          connection.connectionRef === configured.connectionRef &&
          connection.credentialStatus === 'ready' &&
          connection.capabilities?.includes('text.generate'),
      );
      if (!currentConnection) {
        throw new Error(
          '저장된 Design Editor AI 연결이 더 이상 인증되어 있지 않습니다. 도구 설정에서 다시 선택하세요.',
        );
      }
      const connection = currentConnection[1];
      const availableModels = connection.availableModels ?? [];
      const modelId = availableModels.includes(configured.modelId)
        ? configured.modelId
        : connection.selectedModel;
      const modelCatalogRevision = connection.modelCatalogRevision;
      if (configured.providerId === 'codex' && !modelCatalogRevision) {
        throw new Error(
          'Codex App Server model catalog를 확인하지 못했습니다. AI 연결 상태를 새로고침하세요.',
        );
      }
      if (
        modelId &&
        (configured.modelId !== modelId || configured.modelCatalogRevision !== modelCatalogRevision)
      ) {
        const now = new Date().toISOString();
        settings = {
          ...settings,
          updatedAt: now,
          designEditorText: {
            ...configured,
            modelId,
            ...(modelCatalogRevision ? { modelCatalogRevision } : {}),
            expectedPolicyRevision: now,
            updatedAt: now,
          },
        };
        presetTooling.saveToolSettings(settings);
      }
    } else {
      const selectedTextConnection = Object.entries(modelAuth)
        .sort(([left], [right]) => Number(right === 'codex') - Number(left === 'codex'))
        .find(
          ([providerId, connection]) =>
            isDesignEditorTextProvider(providerId) &&
            Boolean(connection.connectionRef) &&
            connection.credentialStatus === 'ready' &&
            connection.capabilities?.includes('text.generate') &&
            (providerId !== 'codex' || Boolean(connection.modelCatalogRevision)),
        );
      if (
        selectedTextConnection?.[1].connectionRef &&
        selectedTextConnection[1].selectedModel &&
        isDesignEditorTextProvider(selectedTextConnection[0])
      ) {
        const [providerId, connection] = selectedTextConnection;
        const connectionRef = connection.connectionRef!;
        const modelId = connection.selectedModel!;
        const now = new Date().toISOString();
        settings = {
          ...settings,
          updatedAt: now,
          designEditorText: {
            schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
            expectedPolicyRevision: now,
            connectionRef,
            providerId,
            modelId,
            ...(connection.modelCatalogRevision
              ? { modelCatalogRevision: connection.modelCatalogRevision }
              : {}),
            reasoningEffort: 'high',
            updatedAt: now,
          },
        };
        presetTooling.saveToolSettings(settings);
      }
    }
    const launch = presetTooling.resolveToolLaunch({ ...input, settings });
    if (!launch.url) throw new Error('Design Editor URL이 설정되지 않았습니다.');

    const grant = await httpJson<ToolLaunchProvisioningGrant>('/team/tool-launch-sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({
        toolId: input.toolId,
        surfaceId: input.surfaceId,
        scope: {
          appId: settings.appId ?? 'agent-runtime-observer',
          ...(settings.launch.runId ? { runId: settings.launch.runId } : {}),
        },
        settingsRevision: settings.updatedAt,
        textPolicy: settings.designEditorText
          ? { ...settings.designEditorText, expectedPolicyRevision: settings.updatedAt }
          : undefined,
        imagePolicy: settings.designEditorImage
          ? { ...settings.designEditorImage, expectedPolicyRevision: settings.updatedAt }
          : undefined,
        idempotencyKey: crypto.randomUUID(),
      }),
      errorMessage: 'Design Editor 실행 세션을 만들지 못했습니다.',
    });
    const resolvedToolOrigin = new URL(launch.url).origin;
    if (
      new URL(grant.toolUrl).origin !== resolvedToolOrigin ||
      new URL(grant.provisionEndpoint).origin !== resolvedToolOrigin
    ) {
      throw new Error('Design Editor launch broker가 허용되지 않은 도구 origin을 반환했습니다.');
    }
    const provisionResponse = await fetch(grant.provisionEndpoint, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ provisioningToken: grant.provisioningToken }),
    });
    if (!provisionResponse.ok) {
      throw new Error('Design Editor 실행 세션을 활성화하지 못했습니다.');
    }
    const provisioned = (await provisionResponse.json()) as {
      session?: { binding?: string };
    };
    const toolSessionBinding = provisioned.session?.binding?.trim();
    if (!toolSessionBinding) {
      throw new Error('Design Editor 실행 세션 binding을 받지 못했습니다.');
    }

    const url = new URL(launch.url);
    url.searchParams.set('toolSessionBinding', toolSessionBinding);
    url.searchParams.set('launcherOrigin', window.location.origin);
    url.searchParams.set('toolSettings', encodeToolSettingsSnapshot(settings));
    const launchUrl = input.displayRuntime.appendPreferencesToUrl(url);
    popup.location.replace(launchUrl.toString());
    presetTooling.registerToolTarget({
      toolId: input.toolId,
      surfaceId: input.surfaceId,
      target: popup,
      origin: url.origin,
      displayRuntime: input.displayRuntime,
      source: 'preset-open',
    });
  } catch (error) {
    if (activeDesignEditorPopup === popup) activeDesignEditorPopup = null;
    popup.document.title = 'Design Editor 실행 실패';
    popup.document.body.textContent =
      error instanceof Error ? error.message : 'Design Editor를 열지 못했습니다.';
    throw error;
  }
}

function isDesignEditorTextProvider(
  providerId: string,
): providerId is 'codex' | 'claude' | 'openai' | 'ollama' {
  return (
    providerId === 'codex' ||
    providerId === 'claude' ||
    providerId === 'openai' ||
    providerId === 'ollama'
  );
}

export function usePresetToolRuntime() {
  const value = useContext(PresetToolRuntimeContext);
  if (!value) {
    throw new Error('usePresetToolRuntime must be used inside PresetToolRuntimeProvider.');
  }
  return value;
}
