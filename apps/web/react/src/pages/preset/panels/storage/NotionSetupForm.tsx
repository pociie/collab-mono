import { useState } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { MaskedTokenField } from './MaskedTokenField';
import type { AdapterConnectionState, StorageCombinedTestResultDto } from './types';

export interface NotionCredentials {
  notionToken:         string;
  notionTeamsDbId:     string;
  notionDocumentsDbId: string;
}

interface NotionSetupFormProps {
  currentState:      AdapterConnectionState;
  notionConfigured?: boolean;
  verifiedToken?:    string;
  onTest:  (token: string) => Promise<StorageCombinedTestResultDto>;
  onSave:  (creds: NotionCredentials, activate: boolean) => Promise<void>;
  onCancel: () => void;
}

export function NotionSetupForm({
  currentState,
  notionConfigured,
  verifiedToken,
  onTest,
  onSave,
  onCancel,
}: NotionSetupFormProps) {
  const [token,     setToken]     = useState('');
  const [resetting, setResetting] = useState(false);
  const [testing,   setTesting]   = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [result,    setResult]    = useState<StorageCombinedTestResultDto | null>(null);

  // 세션 내 테스트 성공 키 또는 백엔드 저장 여부로 표시 분기
  const alreadySaved = notionConfigured && !verifiedToken;
  const showInput    = (!notionConfigured && !verifiedToken) || resetting;
  const activeToken  = showInput ? token.trim() : (verifiedToken ?? '');

  const canTest  = showInput ? !!activeToken : false;
  const canSave  = result?.ok === true || (alreadySaved && !resetting);
  const saveLabel = currentState === 'active' ? '업데이트' : '저장 및 활성화';

  async function handleTest() {
    if (!canTest || testing) return;
    setTesting(true);
    setResult(null);
    try {
      const res = await onTest(activeToken);
      setResult(res);
    } catch (e) {
      setResult({
        ok: false,
        adapter: 'notion',
        endpoints: {},
        counts: {},
        discovered: {},
        diagnostics: [],
        error: e instanceof Error ? e.message : '연결 오류',
      });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave() {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      await onSave(
        {
          notionToken:         activeToken,
          notionTeamsDbId:     result?.discovered.teamsDbId ?? '',
          notionDocumentsDbId: result?.discovered.documentsDbId ?? '',
        },
        currentState !== 'active',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stm-setup-form">
      {notionConfigured && !resetting && (
        <div className="stm-setup-status">
          <Icon name={currentState === 'active' ? 'check' : 'circle'} size={12} />
          <span>
            {currentState === 'active'
              ? '현재 활성화된 어댑터입니다.'
              : '연결이 설정되어 있습니다. 재설정하려면 아래 재설정 버튼을 누르세요.'}
          </span>
        </div>
      )}

      <div className="stm-setup-step">
        <span className="stm-setup-step-num">1</span>
        <div className="stm-setup-step-body">
          <div className="stm-setup-step-label">Notion API 토큰</div>
          <div className="stm-setup-step-hint">
            Notion → Settings → Connections → Develop or manage integrations → New integration
            <br />
            <span style={{ color: 'var(--fg-subtle)' }}>
              신규 형식 <code className="stm-inline-code">ntn_</code> 및 구형 <code className="stm-inline-code">secret_</code> 모두 지원합니다.
            </span>
          </div>
          <div className="stm-setup-input-row">
            {alreadySaved && !resetting ? (
              <MaskedTokenField
                token="저장됨"
                onReset={() => { setResetting(true); setResult(null); }}
              />
            ) : verifiedToken && !resetting ? (
              <MaskedTokenField
                token={verifiedToken}
                onReset={() => { setResetting(true); setResult(null); }}
              />
            ) : (
              <input
                type="password"
                className="stm-setup-input stm-setup-input--mono"
                placeholder="ntn_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                value={token}
                onChange={e => setToken(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            )}
          </div>
        </div>
      </div>

      {result && (
        <div className={`stm-setup-result stm-setup-result--${result.ok ? 'ok' : 'error'}`}>
          <Icon name={result.ok ? 'check' : 'alert-triangle'} size={13} />
          <div className="stm-setup-result-body">
            {result.ok ? (
              <span>연결 성공 · 프로젝트 {result.counts.teams ?? 0}개, 문서 {result.counts.documents ?? 0}개</span>
            ) : (
              <span>{result.error ?? result.diagnostics.find(item => item.severity === 'error')?.message ?? '연결 오류'}</span>
            )}
          </div>
        </div>
      )}

      <div className="stm-setup-actions">
        <button type="button" className="stm-setup-btn stm-setup-btn--secondary" onClick={onCancel}>
          취소
        </button>
        {alreadySaved && !resetting ? (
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
            {testing ? '테스트 중…' : '연결 테스트'}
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
