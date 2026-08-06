import { useEffect, useMemo, useState } from 'react';
import {
  DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
  type DesignEditorTextProviderId,
  type ToolSettingsSnapshot,
} from '@collab/app-tool-runtime';
import { usePresetStore } from '../../store/preset-store';

const TEXT_PROVIDERS = new Set<DesignEditorTextProviderId>(['codex', 'claude', 'openai', 'ollama']);

export function DesignEditorTextRuntimeSettings({
  settings,
  onSaveSettings,
}: {
  settings: ToolSettingsSnapshot | null;
  onSaveSettings(snapshot: ToolSettingsSnapshot): void;
}) {
  const modelAuth = usePresetStore(state => state.modelAuth);
  const eligible = useMemo(
    () =>
      Object.entries(modelAuth).flatMap(([providerId, connection]) =>
        TEXT_PROVIDERS.has(providerId as DesignEditorTextProviderId) &&
        connection.connectionRef &&
        connection.credentialStatus === 'ready' &&
        connection.capabilities?.includes('text.generate')
          ? [{ providerId: providerId as DesignEditorTextProviderId, connection }]
          : [],
      ),
    [modelAuth],
  );
  const current = settings?.designEditorText;
  const [connectionRef, setConnectionRef] = useState(
    current?.connectionRef ?? eligible[0]?.connection.connectionRef ?? '',
  );
  const selected = eligible.find(entry => entry.connection.connectionRef === connectionRef);
  const selectedCatalogReady =
    selected?.providerId !== 'codex' || Boolean(selected.connection.modelCatalogRevision);
  const availableModels = uniqueModels([
    ...(selected?.connection.availableModels ?? []),
    selected?.connection.selectedModel,
    current?.modelId,
  ]);
  const [modelId, setModelId] = useState(
    current?.modelId ?? selected?.connection.selectedModel ?? '',
  );
  const [reasoningEffort, setReasoningEffort] = useState<'low' | 'medium' | 'high'>(
    current?.reasoningEffort ?? 'high',
  );

  useEffect(() => {
    if (current) {
      setConnectionRef(current.connectionRef);
      setModelId(current.modelId);
      setReasoningEffort(current.reasoningEffort);
      return;
    }
    const first = eligible[0];
    if (first) {
      setConnectionRef(first.connection.connectionRef ?? '');
      setModelId(first.connection.selectedModel);
    }
  }, [current, eligible]);

  if (!settings) return null;
  return (
    <details className="stm-tool-service-config">
      <summary>AI 대화·프롬프트 모델</summary>
      <div className="stm-tool-service-config__list">
        <fieldset className="stm-tool-service-config__item">
          <legend>React 인증 모델 공유</legend>
          {eligible.length === 0 ? (
            <p>개인 AI 설정에서 `text.generate` capability가 확인된 모델을 먼저 연결하세요.</p>
          ) : (
            <>
              <label>
                인증 연결
                <select
                  value={connectionRef}
                  onChange={event => {
                    const nextRef = event.currentTarget.value;
                    const next = eligible.find(entry => entry.connection.connectionRef === nextRef);
                    setConnectionRef(nextRef);
                    setModelId(next?.connection.selectedModel ?? '');
                  }}
                >
                  {eligible.map(entry => (
                    <option
                      key={entry.connection.connectionRef}
                      value={entry.connection.connectionRef}
                    >
                      {entry.providerId} · {entry.connection.selectedModel}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                모델
                <select value={modelId} onChange={event => setModelId(event.currentTarget.value)}>
                  {availableModels.map(model => (
                    <option key={model}>{model}</option>
                  ))}
                </select>
              </label>
              <label>
                Reasoning effort
                <select
                  value={reasoningEffort}
                  onChange={event =>
                    setReasoningEffort(event.currentTarget.value as 'low' | 'medium' | 'high')
                  }
                >
                  <option value="low">low</option>
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                </select>
              </label>
              <small>
                이 값은 non-secret launch policy로 전달되며 서버가 연결 소유권과 model catalog를
                다시 검증합니다.
              </small>
              {!selectedCatalogReady ? (
                <p role="status">
                  Codex App Server model catalog를 아직 확인하지 못했습니다. AI 연결 상태를
                  새로고침하세요.
                </p>
              ) : null}
              <button
                className="stm-plugin-action"
                disabled={
                  !selected?.connection.connectionRef || !modelId.trim() || !selectedCatalogReady
                }
                type="button"
                onClick={() => {
                  if (!selected?.connection.connectionRef || !modelId.trim()) return;
                  const now = new Date().toISOString();
                  onSaveSettings({
                    ...settings,
                    updatedAt: now,
                    designEditorText: {
                      schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
                      expectedPolicyRevision: now,
                      connectionRef: selected.connection.connectionRef,
                      providerId: selected.providerId,
                      modelId: modelId.trim(),
                      ...(selected.connection.modelCatalogRevision
                        ? { modelCatalogRevision: selected.connection.modelCatalogRevision }
                        : {}),
                      reasoningEffort,
                      updatedAt: now,
                    },
                  });
                }}
              >
                대화 모델 설정 저장
              </button>
            </>
          )}
        </fieldset>
      </div>
    </details>
  );
}

function uniqueModels(models: Array<string | undefined>): string[] {
  return [
    ...new Set(
      models.map(model => model?.trim()).filter((model): model is string => Boolean(model)),
    ),
  ];
}
