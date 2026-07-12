import { describe, expect, it } from 'vitest';
import {
  CURRENT_DESIGN_VALIDATION_RESULT,
  summarizeValidationResult,
  validationIsSourceApplyReady,
  type DesignValidationResult,
} from './designValidationModel';

describe('design validation model', () => {
  it('summarizes the current validation artifact for the editor panel', () => {
    const summary = summarizeValidationResult(CURRENT_DESIGN_VALIDATION_RESULT);

    expect(summary).toMatchObject({
      status: 'pass',
      totalChecks: CURRENT_DESIGN_VALIDATION_RESULT.checks.length,
      passedChecks: CURRENT_DESIGN_VALIDATION_RESULT.checks.length,
      failedChecks: 0,
      blockedChecks: 0,
      statusLabel: 'Ready',
    });
    expect(summary.scoreDeltaPath).toContain('score-delta.md');
  });

  it('marks source apply review ready only when every check passes', () => {
    expect(validationIsSourceApplyReady(CURRENT_DESIGN_VALIDATION_RESULT)).toBe(true);

    const partialResult: DesignValidationResult = {
      ...CURRENT_DESIGN_VALIDATION_RESULT,
      status: 'partial',
      checks: [
        ...CURRENT_DESIGN_VALIDATION_RESULT.checks.slice(0, -1),
        {
          id: 'visual-audit',
          status: 'blocked',
          evidence: 'visual audit has not run',
        },
      ],
    };

    expect(validationIsSourceApplyReady(partialResult)).toBe(false);
    expect(summarizeValidationResult(partialResult)).toMatchObject({
      status: 'partial',
      totalChecks: CURRENT_DESIGN_VALIDATION_RESULT.checks.length,
      passedChecks: CURRENT_DESIGN_VALIDATION_RESULT.checks.length - 1,
      blockedChecks: 1,
      statusLabel: 'Partial',
    });
  });
});
