import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  compileDesignImageCandidateRequests,
  DESIGN_IMAGE_CONCEPT_PROMPT_PROFILE_VERSION,
  designConceptImageGenerationRequest,
} from './design-image-concept-prompt-profile.js';
import type {
  DesignConceptGenerationPlan,
  DesignIdeationBrief,
} from './design-concept-contracts.js';

describe('design image concept prompt profile', () => {
  it('allocates the bounded count across directions with deterministic prompt hashes', () => {
    const first = request();
    const second = request();

    expect(first.promptProfileVersion).toBe(DESIGN_IMAGE_CONCEPT_PROMPT_PROFILE_VERSION);
    expect(first.candidates).toHaveLength(4);
    expect(first.candidates.map(candidate => candidate.directionId)).toEqual([
      'scatter',
      'heatmap',
      'scatter',
      'heatmap',
    ]);
    expect(first.candidates.map(candidate => candidate.promptHash)).toEqual(
      second.candidates.map(candidate => candidate.promptHash),
    );
    expect(first.candidates[0]?.prompt).toContain('INPUT_AS_DATA_BEGIN');
    expect(first.candidates[0]?.prompt).toContain(
      'The surrounding Design Editor theme is not a constraint',
    );
  });

  it('rejects a plan without a direction instead of inventing one', () => {
    expect(() =>
      compileDesignImageCandidateRequests({
        requestId: 'request-a',
        brief: brief(),
        plan: { ...plan(), directions: [] },
      }),
    ).toThrow('at least one planned direction');
  });

  it('honors an exact request-aware candidate allocation and includes its rationale', () => {
    const adaptivePlan = plan();
    adaptivePlan.directions[0] = {
      ...adaptivePlan.directions[0]!,
      candidateAllocation: 3,
      userGoalHypothesis: 'The user wants the distribution to remain primary.',
      visualGrammarCandidates: ['scatter', 'density-contour'],
      whyThisDiffers: 'Uses position and local density rather than a matrix.',
    };
    adaptivePlan.directions[1] = {
      ...adaptivePlan.directions[1]!,
      candidateAllocation: 1,
    };

    const candidates = compileDesignImageCandidateRequests({
      requestId: 'request-adaptive',
      brief: brief(),
      plan: adaptivePlan,
    });

    expect(candidates.map(candidate => candidate.directionId)).toEqual([
      'scatter',
      'scatter',
      'scatter',
      'heatmap',
    ]);
    expect(candidates[0]?.prompt).toContain('"candidateAllocation": 3');
    expect(candidates[0]?.prompt).toContain('"density-contour"');
    expect(candidates[0]?.prompt).toContain('"whyThisDiffers"');
  });

  it('seals selected image provenance and follow-up lineage into the prompt hash', () => {
    const selectedDirection = plan().directions[0]!;
    const causalBrief: DesignIdeationBrief = {
      ...brief(),
      referenceArtifactIds: ['image-concepts/reference.png'],
      followUp: {
        mode: 'more-from-concept',
        parentConceptSetId: 'set-parent',
        parentPlanFingerprint: 'plan-parent',
        parentArtifactRevision: 2,
        selectedConcept: {
          kind: 'image-concept',
          id: 'image-parent',
          title: 'Parent image',
          summary: 'Distribution-first reference',
          directionId: selectedDirection.id,
          imageReference: {
            artifactRef: 'image-concepts/reference.png',
            contentHash: `sha256:${'a'.repeat(64)}`,
            promptProfileVersion: 'design-editor/image-concept-prompt/v1',
            promptHash: `sha256:${'b'.repeat(64)}`,
          },
        },
        selectedDirection,
        excludedDirectionIds: [selectedDirection.id],
      },
    };
    const first = compileDesignImageCandidateRequests({
      requestId: 'follow-up',
      brief: causalBrief,
      plan: plan(),
    });
    const selectedImage = causalBrief.followUp?.selectedConcept;
    if (selectedImage?.kind !== 'image-concept') {
      throw new Error('test requires an image follow-up concept');
    }
    const changed = compileDesignImageCandidateRequests({
      requestId: 'follow-up',
      brief: {
        ...causalBrief,
        followUp: {
          ...causalBrief.followUp!,
          selectedConcept: {
            ...selectedImage,
            kind: 'image-concept',
            imageReference: {
              ...selectedImage.imageReference,
              contentHash: `sha256:${'c'.repeat(64)}`,
            },
          },
        },
      },
      plan: plan(),
    });

    expect(first[0]?.prompt).toContain('"parentConceptSetId": "set-parent"');
    expect(first[0]?.prompt).toContain(`"contentHash": "sha256:${'a'.repeat(64)}"`);
    expect(first[0]?.prompt).toContain(
      'selected reference image pixels must be used as visual conditioning',
    );
    expect(first[0]?.promptHash).not.toBe(changed[0]?.promptHash);
  });

  it('accepts a hash-sealed Design Editor owned v3 image prompt plan and rejects tampering', () => {
    const ownedPlan = plan();
    const candidates = [0, 1, 2, 3].map(index => {
      const prompt = `Design Editor owned image prompt ${index + 1}`;
      return {
        candidateId: `owned-${index + 1}`,
        directionId: index % 2 === 0 ? 'scatter' : 'heatmap',
        title: `Owned ${index + 1}`,
        rationale: 'Owned by apps/tools/design-editor.',
        altDescription: `Owned concept ${index + 1}.`,
        prompt,
        promptHash: sha256(prompt),
        size: '1536x1024' as const,
        intendedUsage: 'reference' as const,
      };
    });
    const planWithoutHash = {
      schemaVersion: 'design-editor/image-prompt-plan/v1' as const,
      profileVersion: 'design-editor/image-concept-prompt/v3' as const,
      purpose: 'ui-reference' as const,
      requestId: 'generation-action-a',
      candidates,
    };
    ownedPlan.imagePromptPlan = {
      ...planWithoutHash,
      planHash: sha256(JSON.stringify(planWithoutHash)),
    };

    const request = designConceptImageGenerationRequest({
      operationId: 'operation-owned',
      requestId: 'request-owned',
      brief: brief(),
      plan: ownedPlan,
    });
    expect(request.promptProfileVersion).toBe('design-editor/image-concept-prompt/v3');
    expect(request.candidates.map(candidate => candidate.prompt)).toEqual(
      candidates.map(candidate => candidate.prompt),
    );

    ownedPlan.imagePromptPlan.candidates[0]!.prompt = 'tampered';
    expect(() =>
      designConceptImageGenerationRequest({
        operationId: 'operation-tampered',
        requestId: 'request-owned',
        brief: brief(),
        plan: ownedPlan,
      }),
    ).toThrow('candidate hash mismatch');
  });
});

function request() {
  return designConceptImageGenerationRequest({
    operationId: 'operation-a',
    requestId: 'request-a',
    brief: brief(),
    plan: plan(),
  });
}

function sha256(value: string): `sha256:${string}` {
  return `sha256:${createHash('sha256').update(value).digest('hex')}`;
}

function brief() {
  return {
    schemaVersion: 'design-editor/ideation-brief/v1' as const,
    request: '현재 표시되는 그래프 모양을 변경해줘',
    preserve: ['runtime values'],
    change: ['graph grammar'],
    avoid: ['source changes'],
  };
}

function plan(): DesignConceptGenerationPlan {
  return {
    promptProfileVersion: 'design-editor/ideation/v2',
    targetCount: 4,
    batchSize: 4,
    directions: [
      {
        id: 'scatter',
        family: 'core' as const,
        axes: ['visual-metaphor-chart-grammar' as const],
        hypothesis: 'Scatter distribution',
        promptIntent: 'Emphasize the distribution of observations.',
        feasibility: 'reference-only' as const,
      },
      {
        id: 'heatmap',
        family: 'divergent' as const,
        axes: ['information-hierarchy-density' as const],
        hypothesis: 'Heatmap density',
        promptIntent: 'Emphasize correlation density.',
        feasibility: 'reference-only' as const,
      },
    ],
    imageSpec: {
      purpose: 'work-reference' as const,
      aspectRatios: ['16:10'],
      minLongEdge: 1280,
    },
    budget: { maxCandidates: 12, maxRegenerationRounds: 1 as const },
  };
}
