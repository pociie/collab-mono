import { describe, expect, it } from 'vitest';
import type { DesignConversationArtifact } from './design-conversation-contracts.js';
import {
  assertConversationCausalReference,
  completedConversationRef,
  createQueuedRequest,
  resolveFrozenDesignGenerationInput,
} from './agent-runtime-observer-adapter.js';

describe('agent runtime observer conversation causality', () => {
  it('pins only a completed durable turn and rejects queued or partial identities', () => {
    const artifact = conversationArtifact();

    expect(completedConversationRef(artifact, 'thread-a', 'turn-completed')).toEqual({
      threadId: 'thread-a',
      turnId: 'turn-completed',
      turnRevision: 2,
    });
    expect(() => completedConversationRef(artifact, 'thread-a', 'turn-queued')).toThrow(
      'requires a completed durable conversation turn',
    );
    expect(() => completedConversationRef(artifact, 'thread-a', undefined)).toThrow(
      'requires both threadId and turnId',
    );
    expect(completedConversationRef(artifact)).toBeUndefined();
  });

  it('rejects generation commands that change the pinned causal turn', () => {
    const reference = {
      threadId: 'thread-a',
      turnId: 'turn-completed',
      turnRevision: 2,
    };

    expect(() =>
      assertConversationCausalReference(reference, 'thread-a', 'turn-completed'),
    ).not.toThrow();
    expect(() => assertConversationCausalReference(reference, 'thread-a', 'other-turn')).toThrow(
      'causal reference mismatch',
    );
  });

  it('freezes the queued ideation brief, follow-up provenance, plan, and idempotency key', () => {
    const direction = {
      id: 'direction-a',
      family: 'core' as const,
      axes: ['visual-metaphor-chart-grammar' as const],
      hypothesis: 'Distribution first',
      promptIntent: 'Preserve position.',
      feasibility: 'reference-only' as const,
    };
    const brief = {
      schemaVersion: 'design-editor/ideation-brief/v1' as const,
      request: 'Generate more from this image.',
      preserve: ['runtime data'],
      change: ['visual grammar'],
      avoid: ['duplicates'],
      followUp: {
        mode: 'more-from-concept' as const,
        parentConceptSetId: 'set-parent',
        parentPlanFingerprint: 'plan-parent',
        parentArtifactRevision: 1,
        selectedConcept: {
          kind: 'image-concept' as const,
          id: 'image-parent',
          title: 'Image parent',
          summary: 'Distribution',
          directionId: direction.id,
          imageReference: {
            artifactRef: 'image-concepts/parent.png',
            contentHash: `sha256:${'a'.repeat(64)}`,
            promptProfileVersion: 'design-editor/image-concept-prompt/v1',
          },
        },
        selectedDirection: direction,
        excludedDirectionIds: [direction.id],
      },
    };
    const plan = {
      promptProfileVersion: 'design-editor/ideation/v3',
      targetCount: 4,
      batchSize: 4,
      directions: [{ ...direction, candidateAllocation: 4 }],
      imageSpec: {
        purpose: 'work-reference' as const,
        aspectRatios: ['16:10'],
        minLongEdge: 1280,
      },
      budget: { maxCandidates: 4, maxRegenerationRounds: 1 as const },
    };
    const request = createQueuedRequest(
      {
        requestText: brief.request,
        targetNodeIds: ['runtime-static-correlation'],
        targetPropertyIds: [],
        ideationBrief: brief,
        generationPlan: plan,
        idempotencyKey: 'enqueue-action-a',
      },
      'request-a',
    );

    expect(request).toMatchObject({
      idempotencyKey: 'enqueue-action-a',
      ideationBrief: { followUp: { parentConceptSetId: 'set-parent' } },
      generationPlan: { promptProfileVersion: 'design-editor/ideation/v3' },
    });
    expect(resolveFrozenDesignGenerationInput(request, {})).toEqual({
      ideationBrief: brief,
      generationPlan: plan,
    });
    expect(() =>
      resolveFrozenDesignGenerationInput(request, {
        ideationBrief: {
          ...brief,
          followUp: {
            ...brief.followUp,
            selectedConcept: {
              ...brief.followUp.selectedConcept,
              imageReference: {
                ...brief.followUp.selectedConcept.imageReference,
                contentHash: `sha256:${'b'.repeat(64)}`,
              },
            },
          },
        },
      }),
    ).toThrow(/does not match the frozen queued brief/);
  });
});

function conversationArtifact(): DesignConversationArtifact {
  const createdAt = '2026-07-27T00:00:00.000Z';
  return {
    schemaVersion: 'design-editor/conversations/v1',
    appId: 'agent-runtime-observer',
    runId: 'run-a',
    revision: 2,
    generatedAt: createdAt,
    threads: [
      {
        schemaVersion: 'design-editor/conversation-thread/v1',
        id: 'thread-a',
        createdAt,
        updatedAt: createdAt,
        turns: [
          {
            schemaVersion: 'design-editor/conversation-turn/v1',
            id: 'turn-completed',
            threadId: 'thread-a',
            revision: 2,
            userMessage: {
              id: 'user-a',
              role: 'user',
              content: 'request',
              createdAt,
            },
            assistantMessage: {
              id: 'assistant-a',
              role: 'assistant',
              content: 'response',
              createdAt,
            },
            assistantState: 'completed',
            targetSnapshot: null,
            variantSetRefs: [],
            createdAt,
            completedAt: createdAt,
          },
          {
            schemaVersion: 'design-editor/conversation-turn/v1',
            id: 'turn-queued',
            threadId: 'thread-a',
            revision: 1,
            userMessage: {
              id: 'user-b',
              role: 'user',
              content: 'pending request',
              createdAt,
            },
            assistantMessage: {
              id: 'assistant-b',
              role: 'assistant',
              content: '',
              createdAt,
            },
            assistantState: 'queued',
            targetSnapshot: null,
            variantSetRefs: [],
            createdAt,
          },
        ],
      },
    ],
    idempotencyRecords: [],
    sourceApplyAllowed: false,
    notes: [],
  };
}
