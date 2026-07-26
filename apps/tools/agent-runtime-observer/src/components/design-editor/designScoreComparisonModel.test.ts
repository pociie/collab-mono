import { describe, expect, it } from 'vitest';
import {
  CURRENT_DESIGN_SCORE_COMPARISON,
  summarizeScoreComparison,
  type DesignScoreComparison,
} from './designScoreComparisonModel';

describe('design score comparison model', () => {
  it('summarizes the current baseline comparison for the editor panel', () => {
    const summary = summarizeScoreComparison(CURRENT_DESIGN_SCORE_COMPARISON);

    expect(summary).toMatchObject({
      status: 'no-source-apply',
      statusLabel: 'Baseline',
      comparedComponents: 6,
      averageMaskedVisualSimilarityDelta: 0,
      averageDiffPercentDelta: 0,
      favorableMovement: false,
    });
    expect(summary.scorecardLabel).toContain('->');
  });

  it('marks favorable movement when similarity improves or diff decreases', () => {
    const improvedComparison: DesignScoreComparison = {
      ...CURRENT_DESIGN_SCORE_COMPARISON,
      status: 'improved',
      averageMaskedVisualSimilarityDelta: 1.2,
      averageDiffPercentDelta: -0.8,
    };

    expect(summarizeScoreComparison(improvedComparison)).toMatchObject({
      status: 'improved',
      statusLabel: 'Improved',
      favorableMovement: true,
    });
  });
});
