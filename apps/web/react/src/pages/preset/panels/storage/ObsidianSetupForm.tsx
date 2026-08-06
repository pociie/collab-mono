import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { MaskedTokenField } from './MaskedTokenField';
import type { AdapterConnectionState, StorageCombinedTestResultDto } from './types';
import styles from './storage-panel.module.css';

export interface ObsidianCreds {
  apiUrl: string;
  apiKey: string;
}

interface ObsidianSetupFormProps {
  currentState: AdapterConnectionState;
  currentApiUrl?: string;
  obsidianConfigured?: boolean;
  onTest: (creds: ObsidianCreds) => Promise<StorageCombinedTestResultDto>;
  onSave: (creds: ObsidianCreds, activate: boolean) => Promise<void>;
  onCancel: () => void;
}

export function ObsidianSetupForm({
  currentState,
  currentApiUrl,
  obsidianConfigured,
  onTest,
  onSave,
  onCancel,
}: ObsidianSetupFormProps) {
  const [apiUrl, setApiUrl] = useState(currentApiUrl ?? 'https://127.0.0.1:27124');
  const [apiKey, setApiKey] = useState('');
  const [resetting, setResetting] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<StorageCombinedTestResultDto | null>(null);
  const apiUrlId = useId();
  const apiKeyId = useId();
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result && !result.ok) resultRef.current?.focus();
  }, [result]);

  function handleApiKeyChange(value: string) {
    // "Bearer <key>" 형식으로 붙여넣어도 자동 정리
    setApiKey(value.replace(/^Bearer\s+/i, ''));
  }

  // 자격증명은 이 폼의 수명보다 오래 보관하지 않는다.
  const alreadySaved = obsidianConfigured === true;
  const showKeyInput = !alreadySaved || resetting;

  const creds: ObsidianCreds = {
    apiUrl: apiUrl.trim(),
    apiKey: apiKey.trim(),
  };

  const canTest = showKeyInput && Boolean(creds.apiUrl && creds.apiKey);
  const canSave = result?.ok === true || (alreadySaved && !resetting);
  const saveLabel = currentState === 'active' ? '업데이트' : '저장 및 활성화';

  async function handleTest() {
    if (!canTest || testing) return;
    setTesting(true);
    setResult(null);
    try {
      const res = await onTest(creds);
      setResult(res);
    } catch {
      setResult({
        ok: false,
        adapter: 'obsidian',
        endpoints: {},
        counts: {},
        discovered: {},
        diagnostics: [],
        error: '저장소 연결을 확인하지 못했습니다.',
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
    <div
      className={styles.form}
      data-component="storage-credential-form"
      data-state={
        testing || saving ? 'pending' : result?.ok ? 'success' : result ? 'retryable-error' : 'idle'
      }
    >
      {obsidianConfigured && !resetting && (
        <div className={styles.setupStatus}>
          <Icon name={currentState === 'active' ? 'check' : 'circle'} size={12} />
          <span>
            {currentState === 'active'
              ? '현재 활성화된 어댑터입니다.'
              : '연결이 설정되어 있습니다. 재설정하려면 아래 재설정 버튼을 누르세요.'}
          </span>
        </div>
      )}

      {/* Step 1 — 전제 조건 안내 */}
      <div className={styles.setupStep}>
        <span className={styles.stepNumber}>1</span>
        <div className={styles.stepBody}>
          <div className={styles.stepLabel}>Obsidian Local REST API 플러그인 설치</div>
          <div className={styles.stepHint}>Obsidian이 실행 중인 상태에서 다음 단계를 따르세요.</div>
          <ol className={styles.checklist}>
            <li>Obsidian → Settings → Community plugins → Safe mode 해제</li>
            <li>
              Browse 클릭 → <strong>Local REST API</strong> (coddingtonbear) 검색 → Install → Enable
            </li>
            <li>
              플러그인 설정에서 <strong>API Key</strong> 값을 복사해두세요
            </li>
          </ol>
        </div>
      </div>

      {/* Step 2 — API URL */}
      <div className={styles.setupStep}>
        <span className={styles.stepNumber}>2</span>
        <div className={styles.stepBody}>
          <label className={styles.stepLabel} htmlFor={apiUrlId}>
            API URL
          </label>
          <div className={styles.stepHint}>
            HTTPS 기본 포트는 <code className={styles.inlineCode}>27124</code>입니다. 자체 서명
            인증서를 자동으로 허용합니다.
          </div>
          <div className={styles.inputRow}>
            <input
              type="text"
              id={apiUrlId}
              data-slot="endpoint-field"
              data-visual-sensitive="true"
              className={`${styles.input} ${styles.monoInput}`}
              placeholder="https://127.0.0.1:27124"
              value={apiUrl}
              onChange={e => setApiUrl(e.target.value)}
              spellCheck={false}
            />
          </div>
        </div>
      </div>

      {/* Step 3 — API Key */}
      <div className={styles.setupStep}>
        <span className={styles.stepNumber}>3</span>
        <div className={styles.stepBody}>
          <label className={styles.stepLabel} htmlFor={apiKeyId}>
            API Key
          </label>
          <div className={styles.stepHint}>
            Obsidian → Community plugins → Local REST API → 설정 → API Key
            <br />
            <span className={styles.subtleText}>
              복사 시 <code className={styles.inlineCode}>Bearer</code> 접두어가 포함되어도 자동으로
              제거됩니다.
            </span>
          </div>
          <div className={styles.inputRow} data-visual-sensitive="true">
            {alreadySaved && !resetting ? (
              <MaskedTokenField
                token="저장됨"
                onReset={() => {
                  setResetting(true);
                  setResult(null);
                }}
              />
            ) : (
              <>
                <input
                  type={showKey ? 'text' : 'password'}
                  id={apiKeyId}
                  data-slot="credential-field"
                  data-visual-sensitive="true"
                  className={`${styles.input} ${styles.monoInput}`}
                  placeholder="플러그인 설정에서 복사한 API Key"
                  value={apiKey}
                  onChange={e => handleApiKeyChange(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className={`${styles.button} ${styles.iconButton}`}
                  onClick={() => setShowKey(v => !v)}
                  title={showKey ? '숨기기' : '표시'}
                  aria-label={showKey ? 'API 키 숨기기' : 'API 키 표시하기'}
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
        <div
          ref={resultRef}
          className={`${styles.result} ${result.ok ? styles.resultOk : styles.resultError}`}
          role={result.ok ? 'status' : 'alert'}
          aria-live="polite"
          tabIndex={result.ok ? undefined : -1}
          data-slot="status"
        >
          <Icon name={result.ok ? 'check' : 'alert-triangle'} size={13} />
          <div className={styles.resultBody}>
            {result.ok ? (
              <span>
                연결 성공 · 프로젝트 {result.counts.teams ?? 0}개, 문서{' '}
                {result.counts.documents ?? 0}개
              </span>
            ) : (
              <span>저장소 연결을 확인하지 못했습니다.</span>
            )}
          </div>
        </div>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.button} ${styles.secondaryButton}`}
          onClick={onCancel}
        >
          취소
        </button>
        {(testing || saving) && (
          <span className={styles.srOnly} role="status" aria-live="polite">
            {testing ? '저장소 연결을 확인하고 있습니다.' : '저장소 설정을 저장하고 있습니다.'}
          </span>
        )}
        {alreadySaved && !resetting ? (
          <button
            type="button"
            className={`${styles.button} ${styles.secondaryButton}`}
            onClick={() => {
              setResetting(true);
              setResult(null);
            }}
          >
            자격증명 재설정
          </button>
        ) : (
          <button
            type="button"
            className={`${styles.button} ${styles.secondaryButton}`}
            disabled={!canTest || testing}
            onClick={handleTest}
          >
            {testing ? '확인 중…' : '연결 테스트'}
          </button>
        )}
        <button
          type="button"
          className={`${styles.button} ${styles.primaryButton}`}
          disabled={!canSave || saving}
          onClick={handleSave}
        >
          {saving ? '저장 중…' : saveLabel}
        </button>
      </div>
    </div>
  );
}
