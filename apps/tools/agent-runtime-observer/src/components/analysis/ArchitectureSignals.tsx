import type { ObserverViewModel, Tone } from '../../observerModel';

type StatusItem = {
  label: string;
  visualLabel: string;
  value: string;
  helper: string;
  tone: Tone;
};

export function ArchitectureSignals({
  viewModel,
  onOpenDashboard,
}: {
  viewModel: ObserverViewModel;
  onOpenDashboard(): void;
}) {
  const signals = architectureSignals(viewModel);
  return (
    <section
      id="architecture-signals"
      className="panel architecture-signals-panel"
      data-component="architecture-signals"
      aria-labelledby="architecture-signals-title"
    >
      <PanelHeader kicker="아키텍처 신호" labelId="architecture-signals-title" />
      <div className="signal-list">
        {signals.map(signal => (
          <article
            key={signal.label}
            className={`signal-row tone-${signal.tone}`}
            data-component="architecture-signal"
          >
            <span
              className="signal-label"
              data-slot="signal-label"
              data-visual-label={signal.visualLabel}
              aria-label={signal.visualLabel}
            >
              {signal.label}
            </span>
            <strong data-slot="signal-value">{signal.value}</strong>
            <em data-slot="signal-helper">{signal.helper}</em>
          </article>
        ))}
      </div>
      <button
        type="button"
        className="architecture-dashboard-action"
        aria-label="아키텍처 대시보드 지표의 근거가 되는 모듈 우선순위로 이동"
        onClick={onOpenDashboard}
      >
        아키텍처 대시보드 보기
      </button>
    </section>
  );
}

function PanelHeader({ kicker, labelId }: { kicker: string; labelId: string }) {
  return (
    <div className="panel-header">
      <p id={labelId} className="section-kicker">
        {kicker}
      </p>
    </div>
  );
}

function architectureSignals(viewModel: ObserverViewModel): StatusItem[] {
  const cycleCount = viewModel.refactor.modules.filter(module => module.hasCycle).length;
  const highFanInCount = viewModel.refactor.modules.filter(
    module => (module.fanIn ?? 0) > 10,
  ).length;
  const duplicatedHotspots = viewModel.refactor.modules.reduce(
    (sum, module) => sum + Math.max(0, (module.hotspot ?? 0) - 1),
    0,
  );
  const lowTestRatioCount = viewModel.refactor.modules.filter(
    module => (module.testRatio ?? 0) < 0.3,
  ).length;
  const highDebtCount = viewModel.refactor.modules.filter(
    module => module.architectureDebtSignal >= 30,
  ).length;
  const migrationDebt =
    highDebtCount > 0
      ? 'High'
      : viewModel.refactor.modules.some(module => module.architectureDebtSignal >= 15)
        ? 'Medium'
        : 'Low';
  const migrationDebtLabel =
    migrationDebt === 'High' ? '높음' : migrationDebt === 'Medium' ? '중간' : '낮음';
  return [
    {
      label: '순환 의존',
      visualLabel: '순환 의존',
      value: String(cycleCount),
      helper: cycleCount > 0 ? `순환 의존 ${cycleCount}개 포함` : '순환 의존 없음',
      tone: cycleCount > 0 ? 'danger' : 'good',
    },
    {
      label: '높은 Fan-in',
      visualLabel: '고위험 모듈',
      value: String(highFanInCount),
      helper: `Fan-in > 10 모듈 ${highFanInCount}개`,
      tone: highFanInCount > 0 ? 'warn' : 'good',
    },
    {
      label: '중복 핫스팟',
      visualLabel: '복잡도 핫스팟',
      value: String(duplicatedHotspots),
      helper: `핫스팟 점수 ${duplicatedHotspots}`,
      tone: duplicatedHotspots > 10 ? 'danger' : duplicatedHotspots > 0 ? 'warn' : 'good',
    },
    {
      label: '낮은 테스트 비율',
      visualLabel: '낮은 테스트 비율',
      value: String(lowTestRatioCount),
      helper: `Test Ratio < 30% 모듈 ${lowTestRatioCount}개`,
      tone: lowTestRatioCount > 0 ? 'danger' : 'good',
    },
    {
      label: '마이그레이션 부채',
      visualLabel: '마이그레이션 부채',
      value: migrationDebtLabel,
      helper: highDebtCount > 0 ? `즉시 조치 필요 ${highDebtCount}개` : '즉시 조치 없음',
      tone: migrationDebt === 'High' ? 'danger' : migrationDebt === 'Medium' ? 'warn' : 'good',
    },
  ];
}
