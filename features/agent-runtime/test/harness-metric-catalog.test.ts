import { describe, expect, it } from 'vitest';
import {
  HarnessMetricCatalog,
  type HarnessMetricConfig,
} from '../domain/preset/index.js';

const config = (input: {
  readonly id: HarnessMetricConfig['id'];
  readonly enabled: boolean;
  readonly warnThresholdOverride?: string;
}): HarnessMetricConfig => ({
  id: input.id,
  gate: 'Correctness',
  mod: 'WORKFLOW',
  label: input.id,
  defaultWarnThreshold: '>= 1',
  enabled: input.enabled,
  warnThresholdOverride: input.warnThresholdOverride,
});

describe('HarnessMetricCatalog', () => {
  it('owns metric configuration updates and enabled metric reads', () => {
    const catalog = HarnessMetricCatalog.rehydrate([
      config({ id: 'workflow.needs_review_ratio', enabled: true }),
      config({ id: 'workflow.low_confidence_ratio', enabled: false }),
    ]);

    const changes = catalog.applyConfiguration([
      {
        id: 'workflow.low_confidence_ratio',
        enabled: true,
        warnThresholdOverride: '>= 0.25',
      },
    ]);

    expect(changes.hasChanges()).toBe(true);
    expect(changes.updatedIds()).toEqual(['workflow.low_confidence_ratio']);
    expect(changes.snapshot()).toEqual({
      updatedIds: ['workflow.low_confidence_ratio'],
      updatedCount: 1,
    });

    const enabled = catalog.enabledMetrics();
    expect(enabled.map(item => item.id)).toEqual([
      'workflow.needs_review_ratio',
      'workflow.low_confidence_ratio',
    ]);
    expect(enabled.find(item => item.id === 'workflow.low_confidence_ratio')?.warnThresholdOverride)
      .toBe('>= 0.25');

    enabled[0]!.enabled = false;
    const snapshot = catalog.snapshot();
    snapshot[1]!.warnThresholdOverride = 'mutated';

    expect(catalog.enabledMetrics().map(item => item.id)).toEqual([
      'workflow.needs_review_ratio',
      'workflow.low_confidence_ratio',
    ]);
    expect(catalog.snapshot()[1]?.warnThresholdOverride).toBe('>= 0.25');

    const selection = catalog.enabledMetricSelection();
    expect(selection.isEmpty()).toBe(false);
    expect(selection.metricCount()).toBe(2);
    expect(selection.metricIds()).toEqual([
      'workflow.needs_review_ratio',
      'workflow.low_confidence_ratio',
    ]);
    const selectionSnapshot = selection.snapshot();
    selectionSnapshot.metrics[1]!.warnThresholdOverride = 'selection-mutated';
    expect(selection.metrics()[1]?.warnThresholdOverride).toBe('>= 0.25');
  });

  it('answers the signal collection scope for enabled metric assessment', () => {
    const catalog = HarnessMetricCatalog.rehydrate([
      config({ id: 'workflow.needs_review_ratio', enabled: true }),
      config({ id: 'workflow.low_confidence_ratio', enabled: true }),
      config({ id: 'workflow.feedback_resolution_rate', enabled: false }),
    ]);

    const capturedAt = new Date('2026-07-01T12:00:00.000Z');
    const scope = catalog.enabledMetricSelection().signalCollectionScope({ capturedAt });
    const snapshot = scope.snapshot();

    expect(scope.modules()).toEqual(['DOCS', 'MISSION', 'GOAL', 'WORKFLOW']);
    expect(scope.metricIds()).toEqual([
      'workflow.needs_review_ratio',
      'workflow.low_confidence_ratio',
    ]);
    expect(scope.since().toISOString()).toBe('2026-06-24T12:00:00.000Z');
    expect(snapshot).toEqual({
      modules: ['DOCS', 'MISSION', 'GOAL', 'WORKFLOW'],
      metricIds: [
        'workflow.needs_review_ratio',
        'workflow.low_confidence_ratio',
      ],
      since: new Date('2026-06-24T12:00:00.000Z'),
    });

    (snapshot.modules as string[]).push('mutated');
    (snapshot.metricIds as string[]).push('workflow.feedback_resolution_rate');
    snapshot.since.setUTCFullYear(2031);

    expect(scope.modules()).toEqual(['DOCS', 'MISSION', 'GOAL', 'WORKFLOW']);
    expect(scope.metricIds()).toEqual([
      'workflow.needs_review_ratio',
      'workflow.low_confidence_ratio',
    ]);
    expect(scope.since().toISOString()).toBe('2026-06-24T12:00:00.000Z');
  });
});
