import { useState } from 'react';
import { EngineeringListRow } from '../components/EngineeringList';
import { usePresetStore } from '../../../store/preset-store';
import {
  FLOW_CONFIDENCE_ACTION_OPTIONS,
  FLOW_CONFIDENCE_THRESHOLD_OPTIONS,
  FLOW_LIMIT_OPTIONS,
  regenerateFlowArtifacts,
} from '../types';
import type { HarnessFlow, HarnessFlowLimits } from '../types';

type DetailTab = 'limits' | 'confidence' | 'workflow' | 'markdown';

export function FlowCard({ flow }: { flow: HarnessFlow }) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<DetailTab>('limits');
  const updateHarnessFlow = usePresetStore(state => state.updateHarnessFlow);

  function patchFlow(patch: Partial<HarnessFlow>) {
    updateHarnessFlow(flow.id, regenerateFlowArtifacts({ ...flow, ...patch }));
  }

  const limitLabels: Record<keyof HarnessFlowLimits, string> = {
    triggerLimit: '트리거 조건',
    contextLimit: '컨텍스트 범위',
    maxSessionWait: '최대 대기 시간',
    maxCoordination: '최대 조정 횟수',
  };

  return (
    <EngineeringListRow
      title={`${flow.from} → ${flow.to}${flow.isDynamic ? '  · 동적' : ''}`}
      description={flow.isDynamic ? `${flow.trigger} · AI가 런타임에 동적으로 생성` : flow.trigger}
      color={flow.fromColor}
      icon={flow.fromIcon}
      meta={flow.limits.maxSessionWait}
      active={flow.enabled}
      onToggleActive={() => patchFlow({ enabled: !flow.enabled })}
      expanded={expanded}
      onToggleExpanded={() => setExpanded(value => !value)}
    >
      <div className="eng-detail-form">
        <label className="eng-detail-field">
          <span>핸드오프 내용</span>
          <input
            className="eng-input"
            value={flow.handoff}
            onChange={event => patchFlow({ handoff: event.target.value })}
          />
        </label>
        <label className="eng-detail-field">
          <span>리뷰 게이트</span>
          <input
            className="eng-input"
            value={flow.reviewGate}
            onChange={event => patchFlow({ reviewGate: event.target.value })}
          />
        </label>
        <label className="eng-detail-field">
          <span>충돌 규칙</span>
          <input
            className="eng-input"
            value={flow.conflictRule}
            onChange={event => patchFlow({ conflictRule: event.target.value })}
          />
        </label>
        <div className="eng-detail-field">
          <span>자동 공유</span>
          <button
            type="button"
            className="eng-toggle"
            data-active={flow.autoShare ? 'true' : 'false'}
            onClick={() => patchFlow({ autoShare: !flow.autoShare })}
          >
            {flow.autoShare ? '사용' : '사용 안 함'}
          </button>
        </div>

        <div className="eng-detail-tabs eng-detail-field--wide">
          {(['limits', 'confidence', 'workflow', 'markdown'] as DetailTab[]).map(item => (
            <button
              key={item}
              type="button"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
            >
              {item === 'limits'
                ? '실행 제한'
                : item === 'confidence'
                  ? '신뢰도 정책'
                  : item === 'workflow'
                    ? 'Workflow DSL'
                    : 'Markdown'}
            </button>
          ))}
        </div>

        {tab === 'limits' && (
          <div className="eng-detail-grid eng-detail-field--wide">
            {(Object.keys(limitLabels) as (keyof HarnessFlowLimits)[]).map(key => (
              <label key={key} className="eng-detail-field">
                <span>{limitLabels[key]}</span>
                <select
                  className="eng-select"
                  value={flow.limits[key]}
                  onChange={event =>
                    patchFlow({ limits: { ...flow.limits, [key]: event.target.value } })
                  }
                >
                  {FLOW_LIMIT_OPTIONS[key].map(option => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}

        {tab === 'confidence' && (
          <div className="eng-detail-grid eng-detail-field--wide">
            <label className="eng-detail-field">
              <span>실행 Threshold</span>
              <select
                className="eng-select"
                value={String(flow.confidence.threshold)}
                onChange={event =>
                  patchFlow({
                    confidence: {
                      ...flow.confidence,
                      threshold: Number(event.target.value),
                    },
                  })
                }
              >
                {FLOW_CONFIDENCE_THRESHOLD_OPTIONS.map(option => (
                  <option key={option.value} value={String(option.value)}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="eng-detail-field">
              <span>Spawn Budget</span>
              <select
                className="eng-select"
                value={String(flow.confidence.spawnBudgetHint)}
                onChange={event =>
                  patchFlow({
                    confidence: {
                      ...flow.confidence,
                      spawnBudgetHint: Number(event.target.value),
                    },
                  })
                }
              >
                {[1, 2, 3, 4, 5].map(value => (
                  <option key={value} value={String(value)}>
                    {value}개 agent까지
                  </option>
                ))}
              </select>
            </label>
            <label className="eng-detail-field">
              <span>낮은 신뢰도 처리</span>
              <select
                className="eng-select"
                value={flow.confidence.lowConfidenceAction}
                onChange={event =>
                  patchFlow({
                    confidence: {
                      ...flow.confidence,
                      lowConfidenceAction: event.target
                        .value as HarnessFlow['confidence']['lowConfidenceAction'],
                    },
                  })
                }
              >
                {FLOW_CONFIDENCE_ACTION_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {tab === 'workflow' && (
          <label className="eng-detail-field eng-detail-field--wide">
            <span>Workflow DSL</span>
            <textarea
              className="eng-textarea eng-textarea--mono"
              rows={7}
              value={flow.workflow}
              onChange={event => updateHarnessFlow(flow.id, { workflow: event.target.value })}
            />
          </label>
        )}

        {tab === 'markdown' && (
          <label className="eng-detail-field eng-detail-field--wide">
            <span>Markdown</span>
            <textarea
              className="eng-textarea"
              rows={7}
              value={flow.markdown}
              onChange={event => updateHarnessFlow(flow.id, { markdown: event.target.value })}
            />
          </label>
        )}
      </div>
    </EngineeringListRow>
  );
}
