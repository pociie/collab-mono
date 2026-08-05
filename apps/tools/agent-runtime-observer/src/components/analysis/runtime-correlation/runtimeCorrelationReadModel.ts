import type {
  ModulePriorityView,
  ObserverData,
  ObserverViewModel,
  Tone,
} from '../../../observerModel';
import { canonicalFingerprint, type CanonicalSha256 } from './canonicalFingerprint';

export const RUNTIME_CORRELATION_READ_MODEL_SCHEMA =
  'agent-runtime-observer/runtime-correlation-read-model/v1' as const;
export const RUNTIME_CORRELATION_DATA_BINDING_REF =
  'agent-runtime-observer/runtime-correlation-read-model/v1' as const;
export const RUNTIME_CORRELATION_READ_MODEL_REVISION = 1 as const;

export type RuntimeCorrelationPointReadModel = {
  id: string;
  name: string;
  tone: Tone;
  priorityScore: number;
  instability: number;
  hotspot: number;
  fanOut: number;
  architectureDebtSignal: number;
  hasCycle: boolean;
  testRatio: number;
  x: number;
  y: number;
  radius: number;
  selected: boolean;
  selectedLabel?: string;
  ariaLabel: string;
  correlationStrength: number;
  moduleRiskLabel: string;
};

export type RuntimeCorrelationTooltipReadModel = {
  moduleId: string;
  transform: string;
  title: string;
  fields: {
    runtimeRisk: string;
    moduleRisk: string;
    confidence: string;
    context: string;
  };
};

export type RuntimeCorrelationReadModel = {
  schemaVersion: typeof RUNTIME_CORRELATION_READ_MODEL_SCHEMA;
  schemaRevision: typeof RUNTIME_CORRELATION_READ_MODEL_REVISION;
  dataBindingRef: typeof RUNTIME_CORRELATION_DATA_BINDING_REF;
  contentHash: CanonicalSha256;
  filteredCount: number;
  visibleCount: number;
  visibleModuleIds: string[];
  accessibleLabelsHash: CanonicalSha256;
  points: RuntimeCorrelationPointReadModel[];
  selectedModuleId?: string;
  tooltip?: RuntimeCorrelationTooltipReadModel;
  emptyState?: {
    title: string;
    description: string;
  };
  insights: [
    {
      id: 'correlation-band';
      title: string;
      description: string;
    },
    {
      id: 'risk-overlap';
      title: string;
      description: string;
    },
  ];
};

export type CreateRuntimeCorrelationReadModelInput = {
  modules: ModulePriorityView[];
  viewModel: ObserverViewModel;
  sourceMode: ObserverData['sourceMode'];
  sourceLabel: string;
  selectedModuleId?: string;
};

export function createRuntimeCorrelationReadModel(
  input: CreateRuntimeCorrelationReadModelInput,
): RuntimeCorrelationReadModel {
  const visibleModules = input.modules.slice(0, 14);
  const selectedModule = input.modules.find(module => module.id === input.selectedModuleId);
  const selectedSignals = selectedModule
    ? moduleRowSignals(selectedModule, input.viewModel)
    : undefined;
  const points = visibleModules.map(module => {
    const selected = module.id === input.selectedModuleId;
    const position = chartPoint(module);
    const strength = correlationStrength(module);
    const riskLabel = moduleRiskLabel(module);
    return {
      id: module.id,
      name: module.name,
      tone: module.tone,
      priorityScore: module.priorityScore,
      instability: module.instability ?? 0,
      hotspot: module.hotspot ?? 0,
      fanOut: module.fanOut ?? 0,
      architectureDebtSignal: module.architectureDebtSignal,
      hasCycle: module.hasCycle ?? false,
      testRatio: module.testRatio ?? 0,
      x: position.x,
      y: position.y,
      radius: chartPointRadius(module, selected),
      selected,
      ...(selected ? { selectedLabel: compactChartLabel(module.name) } : {}),
      ariaLabel: `${selected ? '선택된 모듈' : '모듈 선택'} ${module.name}. 런타임 우선순위 ${Math.round(module.priorityScore)}. 정적 불안정도 ${formatNumber(module.instability, 2)}. 모듈 위험 ${riskLabel}. 정적 상관도 ${formatNumber(strength, 2)}.`,
      correlationStrength: strength,
      moduleRiskLabel: riskLabel,
    };
  });
  const selectedPoint = selectedModule ? chartPoint(selectedModule) : undefined;
  const tooltip =
    selectedModule && selectedPoint && selectedSignals
      ? {
          moduleId: selectedModule.id,
          transform: `translate(${Math.min(selectedPoint.x + 12, 212)} ${Math.max(selectedPoint.y - 18, 38)})`,
          title: compactChartLabel(selectedModule.name, 22),
          fields: {
            runtimeRisk: selectedSignals.riskLabel,
            moduleRisk: moduleRiskLabel(selectedModule),
            confidence: selectedSignals.confidenceLabel,
            context: selectedSignals.contextLabel,
          },
        }
      : undefined;
  const emptyState =
    visibleModules.length === 0
      ? correlationEmptyCopy(input.sourceMode, input.sourceLabel)
      : undefined;
  const insights = [
    {
      id: 'correlation-band' as const,
      title: selectedModule
        ? `${correlationBand(correlationStrength(selectedModule))} (${formatNumber(correlationStrength(selectedModule), 2)})`
        : '상관 신호 없음',
      description: selectedModule
        ? 'Runtime 위험과 정적 위험이 같은 방향으로 상승합니다.'
        : '모듈을 선택하면 runtime/static 상관 근거가 표시됩니다.',
    },
    {
      id: 'risk-overlap' as const,
      title: '우상단 (위험 중첩)',
      description: selectedModule
        ? `${compactChartLabel(selectedModule.name, 24)}은 ${selectedSignals?.riskLabel ?? '알 수 없음'} 런타임 / ${moduleRiskLabel(selectedModule)} 구조 위험에 위치합니다.`
        : '우상단 후보를 선택해 상세 evidence와 추천 작업을 연결하세요.',
    },
  ] satisfies RuntimeCorrelationReadModel['insights'];

  const unsigned = {
    schemaVersion: RUNTIME_CORRELATION_READ_MODEL_SCHEMA,
    schemaRevision: RUNTIME_CORRELATION_READ_MODEL_REVISION,
    dataBindingRef: RUNTIME_CORRELATION_DATA_BINDING_REF,
    filteredCount: input.modules.length,
    visibleCount: points.length,
    visibleModuleIds: points.map(point => point.id),
    points,
    selectedModuleId: selectedModule?.id ?? null,
    tooltip: tooltip ?? null,
    emptyState: emptyState ?? null,
    insights,
  };
  const accessibleLabelsHash = canonicalFingerprint(points.map(point => point.ariaLabel));

  return {
    ...unsigned,
    selectedModuleId: selectedModule?.id,
    tooltip,
    emptyState,
    accessibleLabelsHash,
    contentHash: canonicalFingerprint({ ...unsigned, accessibleLabelsHash }),
  };
}

export function runtimeCorrelationReadModelIsIntact(readModel: RuntimeCorrelationReadModel) {
  return (
    readModel.schemaVersion === RUNTIME_CORRELATION_READ_MODEL_SCHEMA &&
    readModel.schemaRevision === RUNTIME_CORRELATION_READ_MODEL_REVISION &&
    readModel.dataBindingRef === RUNTIME_CORRELATION_DATA_BINDING_REF &&
    readModel.visibleCount === readModel.points.length &&
    readModel.visibleModuleIds.length === readModel.points.length &&
    readModel.visibleModuleIds.every((id, index) => id === readModel.points[index]?.id) &&
    readModel.accessibleLabelsHash ===
      canonicalFingerprint(readModel.points.map(point => point.ariaLabel)) &&
    readModel.contentHash === runtimeCorrelationReadModelContentHash(readModel)
  );
}

function runtimeCorrelationReadModelContentHash(readModel: RuntimeCorrelationReadModel) {
  return canonicalFingerprint({
    schemaVersion: readModel.schemaVersion,
    schemaRevision: readModel.schemaRevision,
    dataBindingRef: readModel.dataBindingRef,
    filteredCount: readModel.filteredCount,
    visibleCount: readModel.visibleCount,
    visibleModuleIds: readModel.visibleModuleIds,
    points: readModel.points,
    selectedModuleId: readModel.selectedModuleId ?? null,
    tooltip: readModel.tooltip ?? null,
    emptyState: readModel.emptyState ?? null,
    insights: readModel.insights,
    accessibleLabelsHash: readModel.accessibleLabelsHash,
  });
}

function chartPoint(module: ModulePriorityView) {
  return {
    x: 54 + clamp(correlationStrength(module) * 252, 0, 252),
    y:
      186 -
      clamp(module.priorityScore * 1.33 + Math.min(1, (module.hotspot ?? 0) / 8) * 19, 0, 150),
  };
}

function chartPointRadius(module: ModulePriorityView, selected: boolean) {
  return selected ? 7.2 : module.tone === 'danger' ? 6.4 : 5.4;
}

function moduleRowSignals(module: ModulePriorityView, viewModel: ObserverViewModel) {
  const priority = Math.round(module.priorityScore);
  const hasRuntimeEvidence = viewModel.trace.runTraceEventCount > 0;
  const hasContextEvidence = viewModel.context.inspectionStatus !== 'unknown';
  const hasConfidenceEvidence = viewModel.confidence.decision !== 'unknown';
  const contextReadiness = Math.round(
    clamp(
      viewModel.context.readinessScore -
        priority * 0.18 -
        (module.hasCycle ? 6 : 0) +
        (module.testRatio ?? 0) * 8,
    ),
  );
  const confidencePercent = Math.round(
    clamp(
      viewModel.confidence.score * 100 -
        Math.max(0, priority - 60) * 0.35 -
        (module.hasCycle ? 4 : 0),
    ),
  );
  const openCoordinations = viewModel.routing.coordinations.filter(
    coordination => coordination.status === 'open',
  ).length;
  const blockers = Math.min(
    9,
    openCoordinations + (module.hasCycle ? 1 : 0) + ((module.testRatio ?? 0) < 0.3 ? 1 : 0),
  );
  const migrationDebt =
    module.architectureDebtSignal >= 30
      ? '높음'
      : module.architectureDebtSignal >= 15
        ? '중간'
        : '낮음';
  return {
    riskLabel: hasRuntimeEvidence
      ? priority >= 85
        ? '심각'
        : priority >= 65
          ? '높음'
          : priority >= 40
            ? '중간'
            : '낮음'
      : '정적 분석만',
    contextReadiness,
    contextLabel: hasContextEvidence ? `${contextReadiness}%` : 'N/A',
    contextTone: hasContextEvidence ? percentTone(contextReadiness) : 'neutral',
    confidencePercent,
    confidenceLabel: hasConfidenceEvidence ? `${confidencePercent}%` : 'N/A',
    confidenceTone: hasConfidenceEvidence ? percentTone(confidencePercent) : 'neutral',
    blockers,
    migrationDebt,
  };
}

function correlationEmptyCopy(sourceMode: ObserverData['sourceMode'], sourceLabel: string) {
  if (sourceLabel === 'No workspace reports found') {
    return {
      title: '비교할 workspace module이 없습니다.',
      description:
        'refactor-coupling report가 없어 runtime/static correlation을 그리지 않았습니다.',
    };
  }
  if (sourceMode === 'context-report') {
    return {
      title: '정적 module 축이 없습니다.',
      description:
        'context evidence만 로드되어 correlation의 static module risk 축을 계산하지 못했습니다.',
    };
  }
  if (sourceMode === 'empty') {
    return {
      title: '상관관계를 그릴 소스가 없습니다.',
      description: 'workspace report, runtime import, 또는 live socket snapshot을 먼저 로드하세요.',
    };
  }
  return {
    title: '상관관계를 그릴 모듈이 없습니다.',
    description:
      '정적 구조 리포트를 import하거나 workspace analysis를 실행하면 산점도가 생성됩니다.',
  };
}

function moduleRiskLabel(module: ModulePriorityView) {
  if (module.architectureDebtSignal >= 45 || module.hasCycle || (module.testRatio ?? 0) < 0.25)
    return '심각';
  if (module.architectureDebtSignal >= 30 || (module.hotspot ?? 0) >= 5) return '높음';
  if (module.architectureDebtSignal >= 15 || (module.testRatio ?? 0) < 0.5) return '중간';
  return '낮음';
}

function correlationBand(value: number) {
  if (value >= 0.7) return '높은 상관';
  if (value >= 0.45) return '중간 상관';
  return '낮은 상관';
}

function compactChartLabel(label: string, maxLength = 18) {
  return label.length > maxLength ? `${label.slice(0, maxLength - 3)}...` : label;
}

function percentTone(value: number): Tone {
  if (value >= 75) return 'good';
  if (value >= 50) return 'warn';
  return 'danger';
}

function correlationStrength(module: ModulePriorityView) {
  return clamp(
    (module.instability ?? 0) * 0.55 +
      Math.min(1, (module.fanOut ?? 0) / 32) * 0.25 +
      Math.min(1, module.priorityScore / 100) * 0.2,
    0,
    1,
  );
}

function formatNumber(value: number | undefined, digits: number): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '-';
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}
