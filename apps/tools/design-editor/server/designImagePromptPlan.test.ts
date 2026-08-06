import { describe, expect, it } from 'vitest';
import { compileDesignImagePromptPlan } from './designImagePromptPlan';

describe('Design Editor owned image prompt plan', () => {
  it('allocates target-aware candidate prompts and seals every prompt and the plan', () => {
    const plan = compileDesignImagePromptPlan({
      requestId: 'generation-a',
      brief: {
        request: '현재 표 정보를 유지하면서 더 명확한 디자인 시안을 만들어줘.',
        preserve: ['runtime data', 'labels', 'table rows'],
        change: ['clarity'],
        avoid: ['editor chrome', 'invented values'],
      },
      target: {
        nodeId: 'module-priority-table',
        selector: "[data-component='module-priority-table']",
        label: 'Module Priority Table',
      },
      directions: [direction('compact-table', 3), direction('focus-table', 1)],
      targetCount: 4,
      aspectRatios: ['16:10', '4:3'],
    });

    expect(plan).toMatchObject({
      schemaVersion: 'design-editor/image-prompt-plan/v1',
      profileVersion: 'design-editor/image-concept-prompt/v3',
      purpose: 'ui-reference',
    });
    expect(plan.candidates).toHaveLength(4);
    expect(plan.candidates.map(candidate => candidate.directionId)).toEqual([
      'compact-table',
      'compact-table',
      'compact-table',
      'focus-table',
    ]);
    expect(plan.candidates[0]?.prompt).toContain('module-priority-table');
    expect(plan.candidates[0]?.prompt).toContain('Do not inject the surrounding Design Editor');
    expect(
      plan.candidates.every(candidate => /^sha256:[a-f0-9]{64}$/u.test(candidate.promptHash)),
    ).toBe(true);
    expect(plan.planHash).toMatch(/^sha256:[a-f0-9]{64}$/u);
  });
});

function direction(id: string, candidateAllocation: number) {
  return {
    id,
    family: 'core',
    axes: ['information-hierarchy-density'],
    hypothesis: `${id} hypothesis`,
    promptIntent: `${id} intent`,
    candidateAllocation,
  };
}
