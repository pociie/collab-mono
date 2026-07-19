export type DesignScoreComponentDelta = {
  id: string;
  status: 'compared' | 'missing-baseline';
  currentScoreDelta: number | null;
  maskedVisualSimilarityDelta: number | null;
  diffPercentDelta: number | null;
};

export type DesignScoreComparison = {
  schemaVersion: 'score-delta-comparison/v1';
  id: string;
  runId: string;
  baselineId: string;
  currentSummaryId: string;
  status: 'no-source-apply' | 'improved' | 'regressed' | 'unchanged' | 'mixed';
  sourceApplyStatus: string;
  baselineScorecardGeneratedAt: string;
  currentScorecardGeneratedAt: string;
  averageCurrentScoreDelta: number;
  averageMaskedVisualSimilarityDelta: number;
  averageDiffPercentDelta: number;
  componentDeltas: DesignScoreComponentDelta[];
  notes: string[];
};

export type DesignScoreComparisonSummary = {
  status: DesignScoreComparison['status'];
  statusLabel: string;
  comparedComponents: number;
  averageMaskedVisualSimilarityDelta: number;
  averageDiffPercentDelta: number;
  favorableMovement: boolean;
  scorecardLabel: string;
};

export const CURRENT_DESIGN_SCORE_COMPARISON: DesignScoreComparison = {
  schemaVersion: 'score-delta-comparison/v1',
  id: 'score-delta-comparison-initial-preview-scaffold',
  runId: '2026-07-09-module-priority-preview-scaffold',
  baselineId: 'score-delta-baseline-initial-preview-scaffold',
  currentSummaryId: 'score-delta-summary-initial-preview-scaffold',
  status: 'no-source-apply',
  sourceApplyStatus: 'no-source-apply',
  baselineScorecardGeneratedAt: '2026-07-09T06:51:48.319Z',
  currentScorecardGeneratedAt: '2026-07-09T06:51:48.319Z',
  averageCurrentScoreDelta: 0,
  averageMaskedVisualSimilarityDelta: 0,
  averageDiffPercentDelta: 0,
  componentDeltas: [
    createComponentDelta('module-priority-table'),
    createComponentDelta('runtime-static-correlation'),
    createComponentDelta('selected-module-detail'),
    createComponentDelta('evidence-timeline'),
    createComponentDelta('runtime-risk-overview'),
    createComponentDelta('system-status-strip'),
  ],
  notes: [
    'Source apply has not been recorded; this comparison establishes the baseline contract and should not be interpreted as improvement or regression.',
    'Negative diff percent movement is generally favorable; positive masked visual similarity movement is generally favorable.',
  ],
};

export function summarizeScoreComparison(
  comparison: DesignScoreComparison,
): DesignScoreComparisonSummary {
  return {
    status: comparison.status,
    statusLabel: scoreComparisonStatusLabel(comparison.status),
    comparedComponents: comparison.componentDeltas.filter(
      component => component.status === 'compared',
    ).length,
    averageMaskedVisualSimilarityDelta: comparison.averageMaskedVisualSimilarityDelta,
    averageDiffPercentDelta: comparison.averageDiffPercentDelta,
    favorableMovement:
      comparison.averageMaskedVisualSimilarityDelta > 0 || comparison.averageDiffPercentDelta < 0,
    scorecardLabel: `${comparison.baselineScorecardGeneratedAt} -> ${comparison.currentScorecardGeneratedAt}`,
  };
}

function createComponentDelta(id: string): DesignScoreComponentDelta {
  return {
    id,
    status: 'compared',
    currentScoreDelta: 0,
    maskedVisualSimilarityDelta: 0,
    diffPercentDelta: 0,
  };
}

function scoreComparisonStatusLabel(status: DesignScoreComparison['status']) {
  if (status === 'improved') return 'Improved';
  if (status === 'regressed') return 'Regressed';
  if (status === 'unchanged') return 'Unchanged';
  if (status === 'mixed') return 'Mixed';
  return 'Baseline';
}
