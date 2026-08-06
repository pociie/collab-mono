import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { MaskedTokenField } from './MaskedTokenField';
import type { AdapterConnectionState, StorageCombinedTestResultDto } from './types';
import styles from './storage-panel.module.css';

export interface NotionCredentials {
  notionToken: string;
  notionTeamsDbId: string;
  notionDocumentsDbId: string;
}

interface NotionSetupFormProps {
  currentState: AdapterConnectionState;
  notionConfigured?: boolean;
  onTest: (token: string) => Promise<StorageCombinedTestResultDto>;
  onSave: (creds: NotionCredentials, activate: boolean) => Promise<void>;
  onCancel: () => void;
}

export function NotionSetupForm({
  currentState,
  notionConfigured,
  onTest,
  onSave,
  onCancel,
}: NotionSetupFormProps) {
  const [token, setToken] = useState('');
  const [resetting, setResetting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<StorageCombinedTestResultDto | null>(null);
  const tokenId = useId();
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result && !result.ok) resultRef.current?.focus();
  }, [result]);

  // 자격증명은 이 폼의 수명보다 오래 보관하지 않는다.
  const alreadySaved = notionConfigured === true;
  const showInput = !alreadySaved || resetting;
  const activeToken = token.trim();

  const canTest = showInput && Boolean(activeToken);
  const canSave = result?.ok === true || (alreadySaved && !resetting);
  const saveLabel = currentState === 'active' ? '업데이트' : '저장 및 활성화';

  async function handleTest() {
    if (!canTest || testing) return;
    setTesting(true);
    setResult(null);
    try {
      const res = await onTest(activeToken);
      setResult(res);
    } catch {
      setResult({
        ok: false,
        adapter: 'notion',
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
      await onSave(
        {
          notionToken: activeToken,
          notionTeamsDbId: result?.discovered.teamsDbId ?? '',
          notionDocumentsDbId: result?.discovered.documentsDbId ?? '',
        },
        currentState !== 'active',
      );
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
      {notionConfigured && !resetting && (
        <div className={styles.setupStatus}>
          <Icon name={currentState === 'active' ? 'check' : 'circle'} size={12} />
          <span>
            {currentState === 'active'
              ? '현재 활성화된 어댑터입니다.'
              : '연결이 설정되어 있습니다. 재설정하려면 아래 재설정 버튼을 누르세요.'}
          </span>
        </div>
      )}

      <div className={styles.setupStep}>
        <span className={styles.stepNumber}>1</span>
        <div className={styles.stepBody}>
          <label className={styles.stepLabel} htmlFor={tokenId}>
            Notion API 토큰
          </label>
          <div className={styles.stepHint}>
            Notion → Settings → Connections → Develop or manage integrations → New integration
            <br />
            <span className={styles.subtleText}>
              신규 형식 <code className={styles.inlineCode}>ntn_</code> 및 구형{' '}
              <code className={styles.inlineCode}>secret_</code> 모두 지원합니다.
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
              <input
                type="password"
                id={tokenId}
                data-slot="credential-field"
                data-visual-sensitive="true"
                className={`${styles.input} ${styles.monoInput}`}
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
            {testing ? '테스트 중…' : '연결 테스트'}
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
