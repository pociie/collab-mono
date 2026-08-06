import { useEffect, useRef, useState } from 'react';
import type { ModelProvider, ModelAuthEntry } from '@collab/app-admin';
import styles from '@/pages/workspace/workspace.module.css';

export type ReasoningEffort = 'low' | 'medium' | 'high';

export interface AiModelSelection {
  providerId?: string;
  model?: string;
  reasoningEffort: ReasoningEffort;
}

const VENDOR_META: Record<ModelProvider['kind'], { label: string; color: string }> = {
  anthropic: { label: 'Claude', color: '#d97757' },
  openai: { label: 'Codex', color: '#4c9a78' },
  ollama: { label: 'Ollama', color: '#7c83d7' },
};

const EFFORT_LABEL: Record<ReasoningEffort, string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
};

function isAuthenticated(provider: ModelProvider, modelAuth: ModelAuthEntry[]): boolean {
  const auth = modelAuth.find(a => a.providerId === provider.id);
  if (auth?.authenticated) return true;
  if (auth?.apiKey) return true;
  // localHttp는 백엔드가 ollama 제공자에 대해서만 실행할 수 있다 (workflow-ai-client-factory.ts).
  // 다른 종류인데 인증됨으로 표시하면 전송은 되지만 서버가 항상 실행 불가 에러를 돌려준다.
  if (
    provider.kind === 'ollama' &&
    auth?.connectionMethod === 'localHttp' &&
    (auth.baseUrl || provider.baseUrl)
  )
    return true;
  return false;
}

interface AiModelSelectorProps {
  providers: ModelProvider[];
  modelAuth: ModelAuthEntry[];
  selection: AiModelSelection;
  onChange: (next: AiModelSelection) => void;
}

export function AiModelSelector({
  providers,
  modelAuth,
  selection,
  onChange,
}: AiModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const authenticatedProviders = providers.filter(provider => isAuthenticated(provider, modelAuth));

  useEffect(() => {
    if (!open) return;
    function onOutsideClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [open]);

  const activeProvider = authenticatedProviders.find(p => p.id === selection.providerId);
  const activeMeta = activeProvider ? VENDOR_META[activeProvider.kind] : undefined;

  const label = activeProvider
    ? `${activeMeta!.label} · ${selection.model ?? activeProvider.models[0] ?? '?'} · ${EFFORT_LABEL[selection.reasoningEffort]}`
    : authenticatedProviders.length === 0
      ? 'AI 모델 미인증'
      : 'AI 모델 선택';

  function selectVendor(provider: ModelProvider) {
    onChange({
      providerId: provider.id,
      model: provider.models[0],
      reasoningEffort: selection.reasoningEffort,
    });
  }

  return (
    <div className={styles.modelSelectorWrap} ref={wrapRef}>
      <button
        type="button"
        className={`${styles.modelSelectorBtn} ${open ? styles.modelSelectorBtnActive : ''}`}
        onClick={() => authenticatedProviders.length > 0 && setOpen(o => !o)}
        disabled={authenticatedProviders.length === 0}
        title={
          authenticatedProviders.length === 0
            ? 'Preset에서 AI 모델을 인증해 주세요'
            : 'AI 모델 / 추론 정도 설정'
        }
      >
        {activeMeta && (
          <span className={styles.modelSelectorDot} style={{ background: activeMeta.color }} />
        )}
        ✨ {label}
      </button>

      {open && authenticatedProviders.length > 0 && (
        <div className={styles.modelSelectorPopover}>
          <div>
            <div className={styles.modelSelectorLabel}>AI 벤더</div>
            <div className={styles.modelSelectorVendorRow}>
              {authenticatedProviders.map(provider => {
                const meta = VENDOR_META[provider.kind];
                const active = provider.id === selection.providerId;
                return (
                  <button
                    key={provider.id}
                    type="button"
                    className={`${styles.modelSelectorVendorBtn} ${active ? styles.modelSelectorVendorBtnActive : ''}`}
                    style={active ? { color: meta.color, borderColor: meta.color } : undefined}
                    onClick={() => selectVendor(provider)}
                  >
                    <span>{meta.label}</span>
                    <span className={styles.modelSelectorVendorMeta}>인증됨</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeProvider && (
            <div>
              <div className={styles.modelSelectorLabel}>모델</div>
              <select
                className={styles.modelSelectorSelect}
                value={selection.model ?? activeProvider.models[0] ?? ''}
                onChange={e => onChange({ ...selection, model: e.target.value })}
              >
                {activeProvider.models.map(m => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className={styles.modelSelectorLabel}>추론 정도</div>
            <div className={styles.modelSelectorEffortRow}>
              {(['low', 'medium', 'high'] as ReasoningEffort[]).map(effort => (
                <button
                  key={effort}
                  type="button"
                  className={`${styles.modelSelectorEffortBtn} ${selection.reasoningEffort === effort ? styles.modelSelectorEffortBtnActive : ''}`}
                  onClick={() => onChange({ ...selection, reasoningEffort: effort })}
                >
                  {EFFORT_LABEL[effort]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
