import { describe, expect, it } from 'vitest';
import {
  buildObserverViewModel,
  emptyObserverData,
  type ModulePriorityView,
} from '../../../observerModel';
import {
  createRuntimeCorrelationReadModel,
  RUNTIME_CORRELATION_DATA_BINDING_REF,
  runtimeCorrelationReadModelIsIntact,
} from './runtimeCorrelationReadModel';

describe('runtime correlation read model', () => {
  it('preserves the existing scatter coordinates, labels, selection, and insights', () => {
    const module = createModule({
      id: 'module-a',
      name: 'Module A',
      priorityScore: 50,
      hotspot: 4,
      instability: 0.5,
      fanOut: 16,
      testRatio: 0.5,
      architectureDebtSignal: 20,
      tone: 'warn',
    });
    const readModel = createRuntimeCorrelationReadModel({
      modules: [module],
      viewModel: emptyViewModel(),
      sourceMode: 'static-report',
      sourceLabel: 'Fixture report',
      selectedModuleId: module.id,
    });

    expect(readModel.dataBindingRef).toBe(RUNTIME_CORRELATION_DATA_BINDING_REF);
    expect(readModel.contentHash).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(readModel.accessibleLabelsHash).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(readModel.filteredCount).toBe(1);
    expect(readModel.visibleCount).toBe(1);
    expect(readModel.points[0]).toMatchObject({
      id: 'module-a',
      x: 180,
      y: 110,
      radius: 7.2,
      selected: true,
      selectedLabel: 'Module A',
      correlationStrength: 0.5,
      moduleRiskLabel: '중간',
    });
    expect(readModel.points[0]?.ariaLabel).toBe(
      '선택된 모듈 Module A. 런타임 우선순위 50. 정적 불안정도 0.50. 모듈 위험 중간. 정적 상관도 0.50.',
    );
    expect(readModel.tooltip).toMatchObject({
      moduleId: 'module-a',
      transform: 'translate(192 92)',
      title: 'Module A',
      fields: {
        runtimeRisk: '정적 분석만',
        moduleRisk: '중간',
        confidence: 'N/A',
        context: 'N/A',
      },
    });
    expect(readModel.insights[0]).toEqual({
      id: 'correlation-band',
      title: '중간 상관 (0.50)',
      description: 'Runtime 위험과 정적 위험이 같은 방향으로 상승합니다.',
    });
    expect(runtimeCorrelationReadModelIsIntact(readModel)).toBe(true);
  });

  it('keeps input order, limits visible points to 14, and tracks the filtered count', () => {
    const modules = Array.from({ length: 16 }, (_, index) =>
      createModule({
        id: `module-${index}`,
        name: `Module ${index}`,
        priorityScore: index,
      }),
    );
    const readModel = createRuntimeCorrelationReadModel({
      modules,
      viewModel: emptyViewModel(),
      sourceMode: 'static-report',
      sourceLabel: 'Fixture report',
      selectedModuleId: 'module-15',
    });

    expect(readModel.filteredCount).toBe(16);
    expect(readModel.visibleCount).toBe(14);
    expect(readModel.visibleModuleIds).toEqual(modules.slice(0, 14).map(module => module.id));
    expect(readModel.selectedModuleId).toBe('module-15');
    expect(readModel.tooltip?.moduleId).toBe('module-15');
  });

  it('produces deterministic content evidence and rejects tampering', () => {
    const input = {
      modules: [createModule({ id: 'module-a', name: 'Module A' })],
      viewModel: emptyViewModel(),
      sourceMode: 'static-report' as const,
      sourceLabel: 'Fixture report',
    };
    const first = createRuntimeCorrelationReadModel(input);
    const second = createRuntimeCorrelationReadModel(input);
    expect(second.contentHash).toBe(first.contentHash);
    expect(second.accessibleLabelsHash).toBe(first.accessibleLabelsHash);

    second.points[0]!.ariaLabel = 'tampered';
    expect(runtimeCorrelationReadModelIsIntact(second)).toBe(false);
  });

  it('preserves the existing empty-state copy', () => {
    const readModel = createRuntimeCorrelationReadModel({
      modules: [],
      viewModel: emptyViewModel(),
      sourceMode: 'context-report',
      sourceLabel: 'Context only',
    });
    expect(readModel.emptyState).toEqual({
      title: '정적 module 축이 없습니다.',
      description:
        'context evidence만 로드되어 correlation의 static module risk 축을 계산하지 못했습니다.',
    });
  });
});

function emptyViewModel() {
  return buildObserverViewModel(emptyObserverData());
}

function createModule(
  overrides: Partial<ModulePriorityView> & Pick<ModulePriorityView, 'id' | 'name'>,
): ModulePriorityView {
  return {
    priorityScore: 20,
    architectureDebtSignal: 5,
    recommendedAction: '관찰 유지',
    tone: 'good',
    ...overrides,
  };
}
