import { describe, expect, it } from 'vitest';
import { DESIGN_IDEATION_BRIEF_VERSION, type DesignIdeationBrief } from './designIdeationModel';
import { planDesignDirections, selectDesignDiversityAxes } from './designDirectionPlanner';

function brief(overrides: Partial<DesignIdeationBrief> = {}): DesignIdeationBrief {
  return {
    schemaVersion: DESIGN_IDEATION_BRIEF_VERSION,
    request: 'Clarify this component while preserving runtime data.',
    preserve: ['runtime values'],
    change: [],
    avoid: [],
    ...overrides,
  };
}

describe('design direction planning', () => {
  it('produces a deterministic request-aware graph exploration with an exact candidate budget', () => {
    const input = brief({
      request: '현재 표시되는 그래프 모양을 변경해줘.',
      targetSnapshot: {
        nodeId: 'runtime-static-correlation',
        selector: "[data-component='runtime-static-correlation']",
        targetKind: 'chart',
      },
      requestedCount: 8,
    });

    const first = planDesignDirections(input);
    const second = planDesignDirections(input);

    expect(first).toEqual(second);
    expect(first).toHaveLength(8);
    expect(new Set(first.map(direction => direction.id)).size).toBe(first.length);
    expect(
      first.reduce((total, direction) => total + (direction.candidateAllocation ?? 0), 0),
    ).toBe(8);
    expect(first.flatMap(direction => direction.visualGrammarCandidates ?? [])).toEqual(
      expect.arrayContaining([
        'density-contour',
        'proportional-symbol',
        'heatmap-matrix',
        'small-multiples',
        'selected-callout',
      ]),
    );
    expect(first.every(direction => Boolean(direction.whyThisDiffers))).toBe(true);
  });

  it('selects graph, density, and accessibility axes when the brief makes them relevant', () => {
    const axes = selectDesignDiversityAxes(
      brief({
        request:
          'Turn this graph into a compact scan-friendly view with accessible keyboard contrast.',
      }),
    );

    expect(axes).toEqual(
      expect.arrayContaining([
        'visual-metaphor-chart-grammar',
        'information-hierarchy-density',
        'accessibility-legibility',
      ]),
    );
    expect(axes).not.toContain('interaction-motion');
  });

  it('does not inject Editor theme names into an unrelated brief', () => {
    const directions = planDesignDirections(
      brief({
        request: 'Make the table easier to scan without changing its content.',
        preserve: ['labels', 'counts'],
      }),
    );
    const serialized = JSON.stringify(directions).toLowerCase();

    expect(serialized).not.toContain('midnight');
    expect(serialized).not.toContain('ivory');
    expect(serialized).not.toContain('sage');
    expect(serialized).not.toContain('aurora');
  });

  it('keeps an explicitly requested style direction as an explicit constraint', () => {
    const directions = planDesignDirections(
      brief({
        requestedDirections: ['Midnight editorial treatment'],
      }),
    );

    expect(directions.every(direction => direction.promptIntent.includes('Midnight'))).toBe(true);
  });

  it('focuses a magnitude request without mechanically adding an unrelated heatmap direction', () => {
    const directions = planDesignDirections(
      brief({
        request: '버블 크기로 magnitude를 강조하고 기존 점 분포는 보존해줘.',
        targetSnapshot: {
          nodeId: 'runtime-static-correlation',
          selector: "[data-component='runtime-static-correlation']",
          targetKind: 'chart',
        },
        requestedCount: 6,
      }),
    );
    const grammars = directions.flatMap(direction => direction.visualGrammarCandidates ?? []);

    expect(grammars).toEqual(
      expect.arrayContaining(['bubble', 'proportional-symbol', 'scatter', 'selected-callout']),
    );
    expect(grammars).not.toContain('heatmap-matrix');
    expect(
      directions.reduce((total, direction) => total + (direction.candidateAllocation ?? 0), 0),
    ).toBe(6);
  });

  it('does not propose chart grammars for a scanability-only table request', () => {
    const directions = planDesignDirections(
      brief({
        request: '표의 내용을 유지하면서 더 빠르게 스캔할 수 있게 해줘.',
        targetSnapshot: {
          nodeId: 'module-priority-table',
          selector: "[data-component='module-priority-table']",
          targetKind: 'table',
        },
      }),
    );
    const grammars = directions.flatMap(direction => direction.visualGrammarCandidates ?? []);

    expect(grammars).toContain('hierarchy-rebalance');
    expect(grammars).not.toContain('scatter');
    expect(grammars).not.toContain('heatmap-matrix');
    expect(grammars).not.toContain('bubble');
  });

  it('allocates every follow-up candidate to the exact selected direction', () => {
    const selectedDirection = planDesignDirections(
      brief({
        request: '분포를 더 명확하게 보여줘.',
        targetSnapshot: {
          nodeId: 'runtime-static-correlation',
          selector: "[data-component='runtime-static-correlation']",
          targetKind: 'chart',
        },
      }),
    )[0]!;
    const directions = planDesignDirections(
      brief({
        request: '이 방향으로 서로 다른 시안 4개를 더 만들어줘.',
        requestedCount: 4,
        followUp: {
          mode: 'more-from-concept',
          parentConceptSetId: 'set-a',
          parentPlanFingerprint: 'plan-a',
          parentArtifactRevision: 1,
          selectedConcept: {
            kind: 'image-concept',
            id: 'image-a',
            title: 'Distribution',
            summary: 'Distribution first',
            directionId: selectedDirection.id,
            imageReference: {
              artifactRef: 'image-concepts/image-a.png',
              contentHash: `sha256:${'a'.repeat(64)}`,
              promptProfileVersion: 'design-editor/image-concept-prompt/v1',
            },
          },
          selectedDirection,
          excludedDirectionIds: [selectedDirection.id],
        },
      }),
    );

    expect(directions).toHaveLength(1);
    expect(directions[0]).toMatchObject({
      candidateAllocation: 4,
      visualGrammarCandidates: selectedDirection.visualGrammarCandidates,
    });
    expect(directions[0]?.promptIntent).toContain('do not copy the prior image');
  });

  it('excludes prior lineage directions when planning a different-direction batch', () => {
    const initial = planDesignDirections(
      brief({
        request: '현재 표시되는 그래프 모양을 변경해줘.',
        requestedCount: 6,
        targetSnapshot: {
          nodeId: 'runtime-static-correlation',
          selector: "[data-component='runtime-static-correlation']",
          targetKind: 'chart',
        },
      }),
    );
    const followUp = planDesignDirections(
      brief({
        request: '앞서 제안하지 않은 다른 그래프 관점을 6개 더 보여줘.',
        requestedCount: 6,
        targetSnapshot: {
          nodeId: 'runtime-static-correlation',
          selector: "[data-component='runtime-static-correlation']",
          targetKind: 'chart',
        },
        followUp: {
          mode: 'more-directions',
          parentConceptSetId: 'set-a',
          parentPlanFingerprint: 'plan-a',
          parentArtifactRevision: 1,
          excludedDirectionIds: initial.map(direction => direction.id),
        },
      }),
    );
    const priorIds = new Set(initial.map(direction => direction.id));

    expect(followUp).toHaveLength(6);
    expect(followUp.every(direction => !priorIds.has(direction.id))).toBe(true);
    expect(followUp.flatMap(direction => direction.visualGrammarCandidates ?? [])).toEqual(
      expect.arrayContaining(['focus-context', 'confidence-band', 'relationship-map']),
    );
  });
});
