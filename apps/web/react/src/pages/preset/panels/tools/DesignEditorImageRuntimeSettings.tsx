import { useEffect, useMemo, useState } from 'react';
import {
  resolveDesignEditorImageLaunchReadiness,
  type ToolSettingsSnapshot,
} from '@collab/app-tool-runtime';
import { usePresetStore } from '../../store/preset-store';
import { httpJson } from '@/application/http/http-client.js';
import type { PersonalAgentSettingsDto } from '@collab/app-admin';
import {
  createDesignEditorImageRuntimePolicy,
  DESIGN_EDITOR_CRITIC_QUOTA,
  DESIGN_EDITOR_GENERATOR_QUOTA,
  DESIGN_EDITOR_IMAGE_TIMEOUT_MS,
  requiredDesignEditorRuntimeCostMinor,
} from './designEditorImageRuntimeSettingsModel';

export function DesignEditorImageRuntimeSettings({
  settings,
  onSaveSettings,
}: {
  settings: ToolSettingsSnapshot | null;
  onSaveSettings(snapshot: ToolSettingsSnapshot): void;
}) {
  const modelAuth = usePresetStore(state => state.modelAuth);
  const updateModelAuth = usePresetStore(state => state.updateModelAuth);
  const [apiKey, setApiKey] = useState('');
  const [credentialModel, setCredentialModel] = useState('');
  const [credentialCriticModel, setCredentialCriticModel] = useState('');
  const [credentialMessage, setCredentialMessage] = useState('');
  const [credentialPending, setCredentialPending] = useState(false);
  const eligibleConnections = useMemo(
    () =>
      Object.entries(modelAuth).flatMap(([providerId, connection]) =>
        providerId === 'openai' &&
        connection.connectionRef &&
        connection.credentialStatus === 'ready' &&
        connection.capabilities?.includes('image.generate')
          ? [{ providerId, connection }]
          : [],
      ),
    [modelAuth],
  );
  const current = settings?.designEditorImage;
  const readiness = useMemo(
    () =>
      resolveDesignEditorImageLaunchReadiness({
        policy: current,
        connections: Object.entries(modelAuth).flatMap(([providerId, connection]) =>
          connection.connectionRef && connection.credentialStatus
            ? [
                {
                  connectionRef: connection.connectionRef,
                  providerId,
                  credentialStatus: connection.credentialStatus,
                  capabilities: connection.capabilities ?? [],
                  availableModels: connection.availableModels,
                },
              ]
            : [],
        ),
      }),
    [current, modelAuth],
  );
  const initialConnectionRef =
    current?.generator.connectionRef ?? eligibleConnections[0]?.connection.connectionRef ?? '';
  const [connectionRef, setConnectionRef] = useState(initialConnectionRef);
  const selectedConnection = eligibleConnections.find(
    entry => entry.connection.connectionRef === connectionRef,
  );
  const [modelId, setModelId] = useState(
    current?.generator.modelId ?? selectedConnection?.connection.selectedModel ?? '',
  );
  const [unitCostMinor, setUnitCostMinor] = useState(current?.generator.quote.unitCostMinor ?? 0);
  const [maxCostMinor, setMaxCostMinor] = useState(current?.maxCostMinor ?? 0);
  const [quoteRevision, setQuoteRevision] = useState(
    current?.generator.quote.revision ?? operatorQuoteRevision(),
  );
  const [criticEnabled, setCriticEnabled] = useState(current?.critic.enabled ?? false);
  const [criticModelId, setCriticModelId] = useState(
    current?.critic.enabled ? current.critic.modelId : '',
  );
  const [criticUnitCostMinor, setCriticUnitCostMinor] = useState(
    current?.critic.enabled ? current.critic.quote.unitCostMinor : 0,
  );
  const [criticQuoteRevision, setCriticQuoteRevision] = useState(
    current?.critic.enabled ? current.critic.quote.revision : operatorQuoteRevision(),
  );

  useEffect(() => {
    if (current) {
      setConnectionRef(current.generator.connectionRef);
      setModelId(current.generator.modelId);
      setUnitCostMinor(current.generator.quote.unitCostMinor);
      setMaxCostMinor(current.maxCostMinor);
      setQuoteRevision(current.generator.quote.revision);
      setCriticEnabled(current.critic.enabled);
      setCriticModelId(current.critic.enabled ? current.critic.modelId : '');
      setCriticUnitCostMinor(current.critic.enabled ? current.critic.quote.unitCostMinor : 0);
      setCriticQuoteRevision(
        current.critic.enabled ? current.critic.quote.revision : operatorQuoteRevision(),
      );
      return;
    }
    const first = eligibleConnections[0];
    if (!first) return;
    setConnectionRef(first.connection.connectionRef ?? '');
    setModelId(first.connection.selectedModel);
  }, [current, eligibleConnections]);

  const availableModels = selectedConnection
    ? uniqueModels([
        ...(selectedConnection.connection.availableModels ?? []),
        selectedConnection.connection.selectedModel,
        modelId,
      ])
    : [];
  const criticDraft = criticEnabled
    ? {
        enabled: true as const,
        modelId: criticModelId,
        unitCostMinor: criticUnitCostMinor,
        quoteRevision: criticQuoteRevision,
      }
    : { enabled: false as const };
  const requiredCostMinor = requiredDesignEditorRuntimeCostMinor({
    generatorUnitCostMinor: unitCostMinor,
    critic: criticDraft,
  });
  const criticReady =
    !criticEnabled ||
    Boolean(
      selectedConnection?.connection.capabilities?.includes('image.evaluate') &&
      criticModelId.trim() &&
      availableModels.includes(criticModelId.trim()) &&
      criticQuoteRevision.trim() &&
      Number.isSafeInteger(criticUnitCostMinor) &&
      criticUnitCostMinor > 0,
    );
  const canSave = Boolean(
    settings &&
    selectedConnection &&
    modelId.trim() &&
    quoteRevision.trim() &&
    Number.isSafeInteger(unitCostMinor) &&
    unitCostMinor > 0 &&
    criticReady &&
    Number.isSafeInteger(maxCostMinor) &&
    maxCostMinor >= requiredCostMinor,
  );

  if (!settings) return null;

  return (
    <details className="stm-tool-service-config">
      <summary>AI 이미지 실행 설정</summary>
      <div className="stm-tool-service-config__list">
        <fieldset className="stm-tool-service-config__item">
          <legend>
            실제 이미지 생성
            <small>도구 세션 전용</small>
          </legend>
          {eligibleConnections.length === 0 ? (
            <div>
              <p>
                `image.generate` capability가 확인된 OpenAI Images HTTP 연결이 없습니다. Codex CLI
                인증은 이미지 HTTP 인증으로 사용하지 않습니다.
              </p>
              <label>
                OpenAI Images HTTP 모델
                <input
                  autoComplete="off"
                  placeholder="예: gpt-image-2"
                  value={credentialModel}
                  onChange={event => setCredentialModel(event.currentTarget.value)}
                />
              </label>
              <label>
                OpenAI API credential
                <input
                  autoComplete="new-password"
                  placeholder="이 값은 서버 응답이나 도구 설정에 저장되지 않습니다."
                  type="password"
                  value={apiKey}
                  onChange={event => setApiKey(event.currentTarget.value)}
                />
              </label>
              <label>
                Vision critic 모델(선택)
                <input
                  autoComplete="off"
                  placeholder="critic을 사용할 때의 Responses vision model ID"
                  value={credentialCriticModel}
                  onChange={event => setCredentialCriticModel(event.currentTarget.value)}
                />
              </label>
              <button
                className="stm-plugin-action"
                disabled={credentialPending || !apiKey.trim() || !credentialModel.trim()}
                type="button"
                onClick={() => {
                  setCredentialPending(true);
                  setCredentialMessage('');
                  void httpJson<PersonalAgentSettingsDto>('/team/model-credentials/openai', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    cache: 'no-store',
                    body: JSON.stringify({
                      apiKey,
                      selectedModel: credentialModel.trim(),
                      ...(credentialCriticModel.trim()
                        ? { criticModel: credentialCriticModel.trim() }
                        : {}),
                    }),
                    errorMessage: 'OpenAI Images HTTP 연결을 저장하지 못했습니다.',
                  })
                    .then(settings => {
                      const connection = settings.modelAuth.find(
                        entry => entry.providerId === 'openai',
                      );
                      if (!connection)
                        throw new Error('서버가 OpenAI 연결 상태를 반환하지 않았습니다.');
                      updateModelAuth('openai', {
                        value: '',
                        verified: connection.credentialStatus === 'ready',
                        selectedModel: connection.selectedModel ?? credentialModel.trim(),
                        connectionRef: connection.connectionRef,
                        credentialStatus: connection.credentialStatus,
                        capabilities: connection.capabilities,
                        availableModels: connection.availableModels,
                        connectionMethod: connection.connectionMethod,
                        checkedAt: connection.checkedAt,
                      });
                      setApiKey('');
                      setCredentialMessage(
                        'HTTP credential과 모델 접근이 확인되었습니다. 실제 이미지 호출은 아직 실행하지 않았습니다. 비용 정책을 저장하세요.',
                      );
                    })
                    .catch(error => {
                      setCredentialMessage(
                        error instanceof Error ? error.message : '연결에 실패했습니다.',
                      );
                    })
                    .finally(() => setCredentialPending(false));
                }}
              >
                {credentialPending ? '모델 접근 확인 중…' : 'HTTP 이미지 연결 검증 및 저장'}
              </button>
              {credentialMessage ? <p role="status">{credentialMessage}</p> : null}
              <small>
                저장 전 OpenAI Models API로 credential과 선택 모델 접근을 확인합니다. 이미지 생성은
                실행하지 않습니다. credential은 브라우저 저장소, URL, 도구 실행 인자에 포함되지
                않고 Admin이 선택한 서버 저장소에 보관됩니다. 개발용 메모리 저장소는 재시작 시 다시
                입력해야 하며, production은 암호화된 durable 저장소가 없으면 시작되지 않습니다.
              </small>
            </div>
          ) : (
            <>
              <label>
                인증 연결
                <select
                  value={connectionRef}
                  onChange={event => {
                    const nextRef = event.currentTarget.value;
                    const next = eligibleConnections.find(
                      entry => entry.connection.connectionRef === nextRef,
                    );
                    setConnectionRef(nextRef);
                    setModelId(next?.connection.selectedModel ?? '');
                  }}
                >
                  {eligibleConnections.map(entry => (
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
                이미지 모델
                {availableModels.length > 0 ? (
                  <select value={modelId} onChange={event => setModelId(event.currentTarget.value)}>
                    {availableModels.map(model => (
                      <option key={model}>{model}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={modelId}
                    onChange={event => setModelId(event.currentTarget.value)}
                  />
                )}
              </label>
              <label>
                후보 1개 예상 비용(USD minor unit)
                <input
                  min={1}
                  step={1}
                  type="number"
                  value={unitCostMinor || ''}
                  onChange={event => {
                    const nextCost = Number(event.currentTarget.value);
                    setUnitCostMinor(nextCost);
                    setMaxCostMinor(currentMax =>
                      Math.max(
                        currentMax,
                        requiredDesignEditorRuntimeCostMinor({
                          generatorUnitCostMinor: nextCost,
                          critic: criticDraft,
                        }),
                      ),
                    );
                  }}
                />
              </label>
              <label>
                견적 revision
                <input
                  value={quoteRevision}
                  onChange={event => setQuoteRevision(event.currentTarget.value)}
                />
              </label>
              <label>
                세션 최대 비용(USD minor unit)
                <input
                  min={requiredCostMinor}
                  step={1}
                  type="number"
                  value={maxCostMinor || ''}
                  onChange={event => setMaxCostMinor(Number(event.currentTarget.value))}
                />
                <small>현재 최소값: {requiredCostMinor}</small>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={criticEnabled}
                  disabled={
                    !selectedConnection?.connection.capabilities?.includes('image.evaluate')
                  }
                  onChange={event => {
                    const enabled = event.currentTarget.checked;
                    setCriticEnabled(enabled);
                    if (enabled && !criticModelId) {
                      setCriticModelId(availableModels[0] ?? '');
                    }
                  }}
                />
                생성 이미지 Vision critic 사용
              </label>
              {criticEnabled ? (
                <fieldset>
                  <legend>Vision critic</legend>
                  <p>
                    Generator와 같은 HTTP credential을 사용하며 모델과 비용·quota는 별도로
                    검증합니다.
                  </p>
                  <label>
                    Critic 모델
                    <select
                      value={criticModelId}
                      onChange={event => setCriticModelId(event.currentTarget.value)}
                    >
                      <option value="">모델 선택</option>
                      {availableModels.map(model => (
                        <option key={model}>{model}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    평가 1회 예상 비용(USD minor unit)
                    <input
                      min={1}
                      step={1}
                      type="number"
                      value={criticUnitCostMinor || ''}
                      onChange={event => {
                        const nextCost = Number(event.currentTarget.value);
                        setCriticUnitCostMinor(nextCost);
                        setMaxCostMinor(currentMax =>
                          Math.max(
                            currentMax,
                            requiredDesignEditorRuntimeCostMinor({
                              generatorUnitCostMinor: unitCostMinor,
                              critic: {
                                enabled: true,
                                modelId: criticModelId,
                                unitCostMinor: nextCost,
                                quoteRevision: criticQuoteRevision,
                              },
                            }),
                          ),
                        );
                      }}
                    />
                  </label>
                  <label>
                    Critic 견적 revision
                    <input
                      value={criticQuoteRevision}
                      onChange={event => setCriticQuoteRevision(event.currentTarget.value)}
                    />
                  </label>
                  <small>Critic quota {DESIGN_EDITOR_CRITIC_QUOTA}</small>
                </fieldset>
              ) : null}
              <p>
                Generator quota {DESIGN_EDITOR_GENERATOR_QUOTA} · Critic{' '}
                {criticEnabled ? `quota ${DESIGN_EDITOR_CRITIC_QUOTA}` : '비활성'} · Timeout{' '}
                {DESIGN_EDITOR_IMAGE_TIMEOUT_MS}ms
              </p>
              <p data-runtime-readiness={readiness.status}>{readiness.message}</p>
              <button
                className="stm-plugin-action"
                disabled={!canSave}
                type="button"
                onClick={() => {
                  if (!selectedConnection?.connection.connectionRef || !canSave) return;
                  const now = new Date().toISOString();
                  onSaveSettings({
                    ...settings,
                    updatedAt: now,
                    designEditorImage: createDesignEditorImageRuntimePolicy({
                      connectionRef: selectedConnection.connection.connectionRef,
                      generatorModelId: modelId,
                      generatorUnitCostMinor: unitCostMinor,
                      generatorQuoteRevision: quoteRevision,
                      critic: criticDraft,
                      maxCostMinor,
                      now,
                    }),
                  });
                }}
              >
                이미지 실행 설정 저장
              </button>
            </>
          )}
        </fieldset>
      </div>
    </details>
  );
}

function operatorQuoteRevision(): string {
  return `operator-${new Date().toISOString().slice(0, 10)}`;
}

function uniqueModels(models: Array<string | undefined>): string[] {
  return [
    ...new Set(
      models.map(model => model?.trim()).filter((model): model is string => Boolean(model)),
    ),
  ];
}
