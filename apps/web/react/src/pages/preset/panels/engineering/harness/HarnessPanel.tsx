import { Icon } from '@/features/display/ui/Icon';
import { usePresetStore } from '../../../store/preset-store';
import { EngineeringSection } from '../components/EngineeringList';
import { HARNESS_SECTIONS, HARNESS_GATE_COLORS, HARNESS_MOD_COLORS } from '../types';
import { FlowCard } from './FlowCard';

export function HarnessEngineeringSettings() {
  const { harnessFlows, harnessSettings, setHarnessSetting, harnessMetrics, toggleHarnessMetric } =
    usePresetStore();

  return (
    <>
      <EngineeringSection
        title="협업 흐름"
        description="에이전트 간 핸드오프와 리뷰 관계를 관리합니다."
      >
        <div className="eng-list">
          {harnessFlows.map(flow => (
            <FlowCard key={flow.id} flow={flow} />
          ))}
        </div>
      </EngineeringSection>

      <EngineeringSection
        title="실행 정책"
        description="하네스가 공통으로 적용할 실행 환경과 산출물 정책입니다."
      >
        <div className="eng-settings-list">
          {HARNESS_SECTIONS.flatMap(section =>
            section.rows.map(row => {
              const storeKey = `${section.id}.${row.name}`;
              const value = harnessSettings[storeKey] ?? row.value;
              return (
                <div key={storeKey} className="eng-setting-row">
                  <span className="eng-setting-row__icon">
                    <Icon name={section.icon} size={14} />
                  </span>
                  <span className="eng-setting-row__copy">
                    <strong>{row.name}</strong>
                    <span>{row.desc}</span>
                  </span>
                  {row.kind === 'toggle' ? (
                    <button
                      type="button"
                      className="eng-toggle"
                      data-active={value ? 'true' : 'false'}
                      onClick={() => setHarnessSetting(storeKey, !value)}
                    >
                      {value ? '사용' : '사용 안 함'}
                    </button>
                  ) : (
                    <select
                      className="eng-select eng-select--compact"
                      value={value as string}
                      onChange={event => setHarnessSetting(storeKey, event.target.value)}
                    >
                      {(row.options ?? []).map(option => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  )}
                </div>
              );
            }),
          )}
        </div>
      </EngineeringSection>

      <EngineeringSection
        title="평가 지표"
        description="실행 결과에서 추적할 품질과 안전성 지표를 선택합니다."
      >
        <div className="eng-settings-list">
          {harnessMetrics.map(metric => (
            <div key={metric.id} className="eng-setting-row">
              <button
                type="button"
                className="eng-check"
                data-active={metric.enabled ? 'true' : 'false'}
                aria-pressed={metric.enabled}
                onClick={() => toggleHarnessMetric(metric.id)}
              >
                {metric.enabled && <Icon name="check" size={11} />}
              </button>
              <span className="eng-setting-row__copy">
                <strong>{metric.label}</strong>
                <span>
                  {metric.gate} · {metric.mod} · 경고 {metric.warn}
                </span>
              </span>
              <span
                className="eng-metric-token"
                style={{
                  color: HARNESS_GATE_COLORS[metric.gate],
                  borderColor: HARNESS_MOD_COLORS[metric.mod],
                }}
              >
                {metric.mod}
              </span>
            </div>
          ))}
        </div>
      </EngineeringSection>
    </>
  );
}
