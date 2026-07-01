import { useState } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { MaskedTokenField } from './MaskedTokenField';
import type { AdapterConnectionState, StorageCombinedTestResultDto } from './types';

export interface ObsidianCreds {
  apiUrl: string;
  apiKey: string;
}

interface ObsidianSetupFormProps {
  currentState:        AdapterConnectionState;
  currentApiUrl?:      string;
  obsidianConfigured?: boolean;
  verifiedApiKey?:     string;
  onTest:  (creds: ObsidianCreds) => Promise<StorageCombinedTestResultDto>;
  onSave:  (creds: ObsidianCreds, activate: boolean) => Promise<void>;
  onCancel: () => void;
}

export function ObsidianSetupForm({
  currentState,
  currentApiUrl,
  obsidianConfigured,
  verifiedApiKey,
  onTest,
  onSave,
  onCancel,
}: ObsidianSetupFormProps) {
  const [apiUrl,    setApiUrl]    = useState(currentApiUrl ?? 'https://127.0.0.1:27124');
  const [apiKey,    setApiKey]    = useState('');
  const [resetting, setResetting] = useState(false);
  const [showKey,   setShowKey]   = useState(false);
  const [testing,   setTesting]   = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [result,    setResult]    = useState<StorageCombinedTestResultDto | null>(null);

  function handleApiKeyChange(value: string) {
    // "Bearer <key>" 형식으로 붙여넣어도 자동 정리
    setApiKey(value.replace(/^Bearer\s+/i, ''));
  }

  // 이미 저장된 설정이 있으면 키 입력란을 숨기고 마스크 표시
  // verifiedApiKey: 현재 세션에서 테스트 성공한 키 (reload 시 null)
  // obsidianConfigured: 백엔드에 저장된 설정 존재 여부 (reload 후에도 유지)
  const alreadySaved = obsidianConfigured && !verifiedApiKey;
  const showKeyInput = (!obsidianConfigured && !verifiedApiKey) || resetting;

  const creds: ObsidianCreds = {
    apiUrl: apiUrl.trim(),
    apiKey: showKeyInput ? apiKey.trim() : (verifiedApiKey ?? ''),
  };

  const canTest = showKeyInput
    ? !!(creds.apiUrl && creds.apiKey)
    : !!(creds.apiUrl);            // 저장된 설정으로 재연결 테스트 불가 — 키 재입력 필요
  const canSave = (result?.ok === true) || (alreadySaved && !resetting);
  const saveLabel = currentState === 'active' ? '업데이트' : '저장 및 활성화';

  async function handleTest() {
    if (!canTest || testing) return;
    setTesting(true);
    setResult(null);
    try {
      const res = await onTest(creds);
      setResult(res);
    } catch (e) {
      setResult({
        ok: false,
        adapter: 'obsidian',
        endpoints: {},
        counts: {},
        discovered: {},
        diagnostics: [],
        error: e instanceof Error ? e.message : '연결 실패',
      });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave() {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      await onSave(creds, currentState !== 'active');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stm-setup-form">
      {obsidianConfigured && !resetting && (
        <div className="stm-setup-status">
          <Icon name={currentState === 'active' ? 'check' : 'circle'} size={12} />
          <span>
            {currentState === 'active'
              ? '현재 활성화된 어댑터입니다.'
              : '연결이 설정되어 있습니다. 재설정하려면 아래 재설정 버튼을 누르세요.'}
          </span>
        </div>
      )}

      {/* Step 1 — 전제 조건 안내 */}
      <div className="stm-setup-step">
        <span className="stm-setup-step-num">1</span>
        <div className="stm-setup-step-body">
          <div className="stm-setup-step-label">Obsidian Local REST API 플러그인 설치</div>
          <div className="stm-setup-step-hint">
            Obsidian이 실행 중인 상태에서 다음 단계를 따르세요.
          </div>
          <ol className="stm-setup-checklist">
            <li>Obsidian → Settings → Community plugins → Safe mode 해제</li>
            <li>Browse 클릭 → <strong>Local REST API</strong> (coddingtonbear) 검색 → Install → Enable</li>
            <li>플러그인 설정에서 <strong>API Key</strong> 값을 복사해두세요</li>
          </ol>
        </div>
      </div>

      {/* Step 2 — API URL */}
      <div className="stm-setup-step">
        <span className="stm-setup-step-num">2</span>
        <div className="stm-setup-step-body">
          <div className="stm-setup-step-label">API URL</div>
          <div className="stm-setup-step-hint">
            HTTPS 기본 포트는 <code className="stm-inline-code">27124</code>입니다.
            자체 서명 인증서를 자동으로 허용합니다.
          </div>
          <div className="stm-setup-input-row">
            <input
              type="text"
              className="stm-setup-input stm-setup-input--mono"
              placeholder="https://127.0.0.1:27124"
              value={apiUrl}
              onChange={e => setApiUrl(e.target.value)}
              spellCheck={false}
            />
          </div>
        </div>
      </div>

      {/* Step 3 — API Key */}
      <div className="stm-setup-step">
        <span className="stm-setup-step-num">3</span>
        <div className="stm-setup-step-body">
          <div className="stm-setup-step-label">API Key</div>
          <div className="stm-setup-step-hint">
            Obsidian → Community plugins → Local REST API → 설정 → API Key
            <br />
            <span style={{ color: 'var(--fg-subtle)' }}>
              복사 시 <code className="stm-inline-code">Bearer</code> 접두어가 포함되어도 자동으로 제거됩니다.
            </span>
          </div>
          <div className="stm-setup-input-row">
            {alreadySaved && !resetting ? (
              /* 저장된 설정 있음 — 마스크 표시, 재설정 버튼 제공 */
              <MaskedTokenField
                token="저장됨"
                onReset={() => { setResetting(true); setResult(null); }}
              />
            ) : verifiedApiKey && !resetting ? (
              /* 현재 세션에서 테스트 성공한 키 */
              <MaskedTokenField
                token={verifiedApiKey}
                onReset={() => { setResetting(true); setResult(null); }}
              />
            ) : (
              <>
                <input
                  type={showKey ? 'text' : 'password'}
                  className="stm-setup-input stm-setup-input--mono"
                  placeholder="플러그인 설정에서 복사한 API Key"
                  value={apiKey}
                  onChange={e => handleApiKeyChange(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="stm-setup-btn stm-setup-btn--icon"
                  onClick={() => setShowKey(v => !v)}
                  title={showKey ? '숨기기' : '표시'}
                >
                  <Icon name={showKey ? 'lock' : 'circle'} size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 연결 테스트 결과 */}
      {result && (
        <div className={`stm-setup-result stm-setup-result--${result.ok ? 'ok' : 'error'}`}>
          <Icon name={result.ok ? 'check' : 'alert-triangle'} size={13} />
          <div className="stm-setup-result-body">
            {result.ok ? (
              <span>연결 성공 · 프로젝트 {result.counts.teams ?? 0}개, 문서 {result.counts.documents ?? 0}개</span>
            ) : (
              <span>{result.error ?? result.diagnostics.find(item => item.severity === 'error')?.message ?? '연결 실패'}</span>
            )}
          </div>
        </div>
      )}

      <div className="stm-setup-actions">
        <button type="button" className="stm-setup-btn stm-setup-btn--secondary" onClick={onCancel}>
          취소
        </button>
        {alreadySaved && !resetting ? (
          /* 저장된 상태 — 재설정 버튼으로 새 키 입력 유도 */
          <button
            type="button"
            className="stm-setup-btn stm-setup-btn--secondary"
            onClick={() => { setResetting(true); setResult(null); }}
          >
            자격증명 재설정
          </button>
        ) : (
          <button
            type="button"
            className="stm-setup-btn stm-setup-btn--secondary"
            disabled={!canTest || testing}
            onClick={handleTest}
          >
            {testing ? '확인 중…' : '연결 테스트'}
          </button>
        )}
        <button
          type="button"
          className="stm-setup-btn stm-setup-btn--primary"
          disabled={!canSave || saving}
          onClick={handleSave}
        >
          {saving ? '저장 중…' : saveLabel}
        </button>
      </div>
    </div>
  );
}
