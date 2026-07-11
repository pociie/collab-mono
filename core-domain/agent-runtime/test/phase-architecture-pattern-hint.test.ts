import { describe, expect, it } from 'vitest';
import {
  projectAgentRuntimePhaseArchitecturePatternHint,
} from '../read-model.js';

describe('projectAgentRuntimePhaseArchitecturePatternHint', () => {
  it('projects a report-only pattern selection report into an immutable runtime hint', () => {
    const nestedPatterns = ['generator_validator'] as const;
    const hint = projectAgentRuntimePhaseArchitecturePatternHint({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      recommendedPrimaryPattern: 'pipeline',
      nestedPatterns,
      confidence: 'high',
      status: 'report_only',
    });

    expect(hint).toEqual({
      phaseId: 'agent-runtime-preparation',
      phaseName: 'Agent Runtime Preparation',
      primaryPattern: 'pipeline',
      nestedPatterns: ['generator_validator'],
      confidence: 'high',
      source: 'report_only',
    });
    expect(hint.nestedPatterns).not.toBe(nestedPatterns);
  });

  it('defaults missing nested patterns to an empty list', () => {
    expect(projectAgentRuntimePhaseArchitecturePatternHint({
      phaseId: 'conversation-route-contract',
      recommendedPrimaryPattern: 'expert_pool',
      confidence: 'medium',
    })).toMatchObject({
      phaseId: 'conversation-route-contract',
      primaryPattern: 'expert_pool',
      nestedPatterns: [],
      confidence: 'medium',
      source: 'report_only',
    });
  });
});
