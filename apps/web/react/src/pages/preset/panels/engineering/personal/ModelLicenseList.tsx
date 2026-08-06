import { useState } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { EngineeringListRow } from '../components/EngineeringList';
import { usePresetStore } from '../../../store/preset-store';

const MODEL_DEFS = [
  {
    id: 'claude',
    name: 'Claude',
    desc: '기획, 문서와 리뷰 작업에 사용하는 대화형 모델',
    keyLabel: 'API Key',
    models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
    color: '#d97757',
  },
  {
    id: 'codex',
    name: 'Codex',
    desc: '코드 작성, 리팩터링과 테스트 생성에 사용하는 모델',
    keyLabel: 'API Key',
    models: ['codex-mini-latest', 'o3', 'o4-mini'],
    color: '#4c9a78',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    desc: '민감한 팀 문서를 로컬에서 처리하는 모델 런타임',
    keyLabel: '엔드포인트 URL',
    models: ['gemma4:31b-cloud'],
    color: '#7c83d7',
  },
] as const;

export function ModelLicenseList() {
  const { modelAuth, updateModelAuth } = usePresetStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleKeyId, setVisibleKeyId] = useState<string | null>(null);

  return (
    <div className="eng-list">
      {MODEL_DEFS.map(model => {
        const entry = modelAuth[model.id] ?? {
          value: '',
          verified: false,
          selectedModel: model.models[0],
        };
        const expanded = expandedId === model.id;
        const showKey = visibleKeyId === model.id;

        return (
          <EngineeringListRow
            key={model.id}
            title={model.name}
            description={model.desc}
            color={model.color}
            icon="activity"
            meta={entry.selectedModel}
            statusLabel={entry.verified ? '인증됨' : '미인증'}
            statusTone={entry.verified ? 'positive' : 'muted'}
            expanded={expanded}
            onToggleExpanded={() =>
              setExpandedId(current => (current === model.id ? null : model.id))
            }
          >
            <div className="eng-detail-form">
              <label className="eng-detail-field">
                <span>{model.keyLabel}</span>
                <div className="eng-input-group">
                  <input
                    className="eng-input"
                    type={showKey ? 'text' : 'password'}
                    value={entry.value}
                    placeholder={model.id === 'ollama' ? 'http://localhost:11434' : 'sk-...'}
                    onChange={event =>
                      updateModelAuth(model.id, { value: event.target.value, verified: false })
                    }
                  />
                  <button
                    type="button"
                    className="eng-icon-btn"
                    aria-label={showKey ? '인증 정보 숨기기' : '인증 정보 표시'}
                    onClick={() => setVisibleKeyId(showKey ? null : model.id)}
                  >
                    <Icon name={showKey ? 'eye-off' : 'eye'} size={14} />
                  </button>
                </div>
              </label>
              <label className="eng-detail-field">
                <span>모델 선택</span>
                <select
                  className="eng-select"
                  value={entry.selectedModel}
                  onChange={event =>
                    updateModelAuth(model.id, { selectedModel: event.target.value })
                  }
                >
                  {model.models.map(option => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <div className="eng-detail-actions eng-detail-field--wide">
                <button
                  type="button"
                  className="eng-btn eng-btn--primary"
                  disabled={!entry.value.trim()}
                  onClick={() => updateModelAuth(model.id, { verified: true })}
                >
                  인증 확인
                </button>
              </div>
            </div>
          </EngineeringListRow>
        );
      })}
    </div>
  );
}
