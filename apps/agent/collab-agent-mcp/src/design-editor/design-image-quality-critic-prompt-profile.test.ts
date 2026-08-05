import { describe, expect, it } from 'vitest';
import {
  compileDesignImageQualityCriticPrompt,
  DESIGN_IMAGE_QUALITY_CRITIC_OUTPUT_SCHEMA,
} from './design-image-quality-critic-prompt-profile.js';

describe('design image quality critic prompt profile', () => {
  it('keeps user requirements as data and does not impose the editor theme', () => {
    const prompt = compileDesignImageQualityCriticPrompt({
      brief: {
        schemaVersion: 'design-editor/ideation-brief/v1',
        request: '현재 표시되는 그래프 모양을 변경해줘',
        preserve: ['correlation values'],
        change: ['chart grammar'],
        avoid: ['invented data'],
        usageContext: 'analytics workspace',
      },
      direction: {
        id: 'direction-heatmap',
        family: 'divergent',
        axes: ['visual-metaphor-chart-grammar'],
        hypothesis: 'Use a heatmap to emphasize correlation density.',
        promptIntent: 'Explore a readable heatmap.',
        feasibility: 'reference-only',
      },
      concept: {
        kind: 'image-concept',
        id: 'concept-a',
        directionId: 'direction-heatmap',
        title: 'Heatmap concept',
        rationale: 'Emphasize density.',
        altDescription: 'A heatmap interface concept.',
        artifactRef: 'image-concepts/concept-a.png',
        mimeType: 'image/png',
        width: 1280,
        height: 800,
        aspectRatio: '16:10',
        contentHash: `sha256:${'a'.repeat(64)}`,
        origin: {
          kind: 'provider',
          providerId: 'provider',
          modelId: 'model',
          promptProfileVersion: 'design-editor/image-concept-prompt/v1',
        },
        executable: false,
        sourceApplyAllowed: false,
      },
    });

    expect(prompt).toContain('INPUT_AS_DATA_BEGIN');
    expect(prompt).toContain('현재 표시되는 그래프 모양을 변경해줘');
    expect(prompt).toContain('direction-heatmap');
    expect(prompt).toContain('Do not assume the surrounding Design Editor theme');
    expect(prompt).not.toContain('apply display-system theme to the generated image');
  });

  it('publishes a closed strict-output-compatible schema', () => {
    expect(DESIGN_IMAGE_QUALITY_CRITIC_OUTPUT_SCHEMA).toMatchObject({
      type: 'object',
      additionalProperties: false,
      required: ['scores', 'findings', 'regenerationGuidance'],
      properties: {
        scores: {
          additionalProperties: false,
          required: [
            'requestFit',
            'visualDistinctiveness',
            'legibility',
            'accessibility',
            'dataFidelity',
            'implementationFeasibility',
          ],
        },
      },
    });
  });
});
