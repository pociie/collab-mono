import { describe, expect, it } from 'vitest';
import type { DesignDirectionPlan, DesignIdeationBrief } from './designIdeationModel';
import { resolveStructuredDesignDirectionPlan } from './structuredDirectionPlanningPolicy';

const promptHash = `sha256:${'a'.repeat(64)}` as const;

describe('structured direction planning policy', () => {
  it('uses a schema-valid provider plan and records provider provenance', () => {
    const directions = [direction('provider-a', 2), direction('provider-b', 2)];
    const result = resolveStructuredDesignDirectionPlan({
      brief: brief(),
      targetCount: 4,
      structuredPlan: {
        status: 'completed',
        directions,
        providerId: 'chat-gateway:codex',
        modelId: 'runtime-default',
        promptProfileVersion: 'design-editor/direction-planner/v1',
        promptHash,
      },
    });

    expect(result.directions).toBe(directions);
    expect(result.directionPlanning).toEqual({
      source: 'provider',
      promptProfileVersion: 'design-editor/direction-planner/v1',
      promptHash,
      providerId: 'chat-gateway:codex',
      modelId: 'runtime-default',
    });
  });

  it('falls back deterministically when the provider is unavailable', () => {
    const first = resolveStructuredDesignDirectionPlan({
      brief: brief(),
      targetCount: 4,
      structuredPlan: {
        status: 'unavailable',
        directions: [],
        reason: 'chat gateway offline',
        promptProfileVersion: 'design-editor/direction-planner/v1',
        promptHash,
      },
    });
    const second = resolveStructuredDesignDirectionPlan({
      brief: brief(),
      targetCount: 4,
      structuredPlan: {
        status: 'unavailable',
        directions: [],
        reason: 'chat gateway offline',
        promptProfileVersion: 'design-editor/direction-planner/v1',
        promptHash,
      },
    });

    expect(first.directions).toEqual(second.directions);
    expect(first.directionPlanning).toMatchObject({
      source: 'deterministic-fallback',
      promptHash,
      fallbackReason: 'chat gateway offline',
    });
  });

  it('rejects provider output that violates allocation or follow-up lineage policy', () => {
    const invalidAllocation = resolveStructuredDesignDirectionPlan({
      brief: brief(),
      targetCount: 4,
      structuredPlan: completed([direction('provider-a', 1)]),
    });
    const selectedDirectionFollowUp = resolveStructuredDesignDirectionPlan({
      brief: brief({
        mode: 'more-from-concept',
        parentConceptSetId: 'set-1',
        parentPlanFingerprint: 'fingerprint-1',
        parentArtifactRevision: 1,
        selectedDirection: direction('selected-direction', 4),
        excludedDirectionIds: [],
      }),
      targetCount: 4,
      structuredPlan: completed([direction('provider-a', 4)]),
    });
    const excludedDirectionFollowUp = resolveStructuredDesignDirectionPlan({
      brief: brief({
        mode: 'more-directions',
        parentConceptSetId: 'set-1',
        parentPlanFingerprint: 'fingerprint-1',
        parentArtifactRevision: 1,
        excludedDirectionIds: ['provider-a'],
      }),
      targetCount: 4,
      structuredPlan: completed([direction('provider-a', 4)]),
    });

    expect(invalidAllocation.directionPlanning.fallbackReason).toBe(
      'provider-direction-plan-policy-rejected',
    );
    expect(selectedDirectionFollowUp.directions).toHaveLength(1);
    expect(selectedDirectionFollowUp.directions[0]).toMatchObject({
      id: 'direction-follow-up-selected-direction',
      candidateAllocation: 4,
      visualGrammarCandidates: ['scatter', 'hexbin'],
    });
    expect(excludedDirectionFollowUp.directions.every(item => item.id !== 'provider-a')).toBe(true);
  });
});

function brief(followUp?: DesignIdeationBrief['followUp']): DesignIdeationBrief {
  return {
    schemaVersion: 'design-editor/ideation-brief/v1',
    request: '현재 표시되는 그래프 모양을 변경해줘.',
    targetSnapshot: {
      appId: 'agent-runtime-observer',
      nodeId: 'runtime-correlation',
      selector: '[data-design-node-id="runtime-correlation"]',
      propertyIds: ['graph-shape'],
    },
    preserve: ['runtime data', 'labels'],
    change: ['graph shape'],
    avoid: ['invented values'],
    usageContext: 'analysis workspace',
    requestedCount: 4,
    followUp,
  };
}

function direction(id: string, candidateAllocation: number): DesignDirectionPlan {
  return {
    id,
    family: 'core',
    feasibility: 'executable',
    axes: ['visual-metaphor-chart-grammar'],
    userGoalHypothesis: '데이터 분포를 더 빠르게 파악하려는 요청입니다.',
    hypothesis: '위치 기반 표현은 데이터 분포와 이상치를 강조할 수 있습니다.',
    promptIntent: '런타임 데이터와 축 의미를 유지한 그래프 문법을 탐색합니다.',
    visualGrammarCandidates: ['scatter', 'hexbin'],
    preservationContract: ['runtime data', 'labels'],
    risks: ['overplotting'],
    candidateAllocation,
    whyThisDiffers: `${id}는 다른 시각 부호화 채널을 우선합니다.`,
  };
}

function completed(directions: DesignDirectionPlan[]) {
  return {
    status: 'completed' as const,
    directions,
    providerId: 'chat-gateway:codex',
    modelId: 'runtime-default',
    promptProfileVersion: 'design-editor/direction-planner/v1' as const,
    promptHash,
  };
}
