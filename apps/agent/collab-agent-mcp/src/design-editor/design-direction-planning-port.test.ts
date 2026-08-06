import { describe, expect, it, vi } from 'vitest';
import {
  compileDesignDirectionPlanningPrompt,
  parseDesignDirectionPlanningText,
  runStructuredDesignDirectionPlanning,
  UnavailableDesignDirectionPlanningAdapter,
  type DesignDirectionPlanningPort,
} from './design-direction-planning-port.js';

const brief = {
  schemaVersion: 'design-editor/ideation-brief/v1' as const,
  request: '현재 표시되는 그래프 모양을 변경해줘.',
  preserve: ['runtime data', 'labels'],
  change: ['chart grammar'],
  avoid: ['invented values'],
};

describe('structured design direction planning port', () => {
  it('seals brief input in a versioned prompt without inheriting editor theme', () => {
    const compiled = compileDesignDirectionPlanningPrompt({ brief, targetCount: 6 });
    expect(compiled.prompt).toContain('INPUT_AS_DATA_BEGIN');
    expect(compiled.prompt).toContain('design-editor/direction-planner/v1');
    expect(compiled.prompt).not.toMatch(/midnight|ivory|aurora/iu);
    expect(compiled.promptHash).toMatch(/^sha256:[a-f0-9]{64}$/u);
  });

  it('returns unavailable without calling a provider', async () => {
    const result = await runStructuredDesignDirectionPlanning({
      port: new UnavailableDesignDirectionPlanningAdapter('not-configured'),
      brief,
      targetCount: 6,
      signal: new AbortController().signal,
    });
    expect(result).toMatchObject({
      status: 'unavailable',
      directions: [],
      reason: 'not-configured',
    });
  });

  it('accepts schema-valid, non-overlapping directions with exact allocation', async () => {
    const plan = vi.fn(async () => payload());
    const result = await runStructuredDesignDirectionPlanning({
      port: port(plan),
      brief,
      targetCount: 6,
      signal: new AbortController().signal,
    });
    expect(plan).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      status: 'completed',
      providerId: 'fake-direction-provider',
      modelId: 'fake-direction-model',
      directions: [
        { id: 'distribution', candidateAllocation: 3 },
        { id: 'density', candidateAllocation: 3 },
      ],
    });
  });

  it('fails closed on markdown, allocation drift, or semantic duplicates', () => {
    expect(() =>
      parseDesignDirectionPlanningText(`\`\`\`json\n${JSON.stringify(payload())}\n\`\`\``, 6),
    ).toThrow('bare JSON');
    const drift = payload();
    drift.directions[0]!.candidateAllocation = 2;
    expect(() => parseDesignDirectionPlanningText(JSON.stringify(drift), 6)).toThrow(
      'allocation mismatch',
    );
    const duplicate = payload();
    duplicate.directions[1] = {
      ...duplicate.directions[0]!,
      id: 'duplicate',
      candidateAllocation: 3,
    };
    expect(() => parseDesignDirectionPlanningText(JSON.stringify(duplicate), 6)).toThrow(
      'duplicates another direction',
    );
  });
});

function port(plan: DesignDirectionPlanningPort['plan']): DesignDirectionPlanningPort {
  return {
    async capability() {
      return {
        status: 'available',
        providerId: 'fake-direction-provider',
        modelId: 'fake-direction-model',
      };
    },
    plan,
  };
}

function payload() {
  return {
    directions: [
      {
        id: 'distribution',
        family: 'core',
        axes: ['visual-metaphor-chart-grammar', 'information-hierarchy-density'],
        hypothesis: 'Show clusters and outliers through position.',
        promptIntent: 'Explore scatter, contour, and marginal distribution.',
        feasibility: 'executable',
        userGoalHypothesis: 'The user wants data distribution to be easier to read.',
        visualGrammarCandidates: ['scatter', 'density-contour'],
        preservationContract: ['runtime values', 'axis meaning'],
        risks: ['overplotting'],
        candidateAllocation: 3,
        whyThisDiffers: 'Uses position and local density.',
      },
      {
        id: 'density',
        family: 'divergent',
        axes: ['visual-metaphor-chart-grammar', 'accessibility-legibility'],
        hypothesis: 'Show relationship density through a binned matrix.',
        promptIntent: 'Explore heatmap and binned density with redundant cues.',
        feasibility: 'convertible',
        userGoalHypothesis: 'The user wants dense correlations to dominate.',
        visualGrammarCandidates: ['heatmap-matrix', 'binned-density'],
        preservationContract: ['correlation meaning', 'labels'],
        risks: ['color-only encoding'],
        candidateAllocation: 3,
        whyThisDiffers: 'Uses aggregation and a matrix rather than individual positions.',
      },
    ],
  };
}
