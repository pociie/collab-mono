import { describe, expect, it } from 'vitest';
import type {
  WorkflowAIClient,
  WorkflowAIClientInput,
} from '../application/ports/outbound/workflow-ai-client.js';
import { createModelRuntimeDisclosureCandidateSelector } from '../adapters/outbound/context-discovery/model-runtime-disclosure-candidate-selector.js';
import type { RuntimeCapabilityIndexSnapshot } from '../domain/runtime-context-discovery/index.js';

const capabilityIndex: RuntimeCapabilityIndexSnapshot = {
  indexDigest: 'sha256:index',
  sourceRevision: 'revision-1',
  descriptors: [
    {
      id: 'skill:context:123',
      kind: 'skill',
      name: 'Context Engineering',
      summary: 'Select repository context for runtime requests.',
      tags: ['context', 'runtime'],
      sourceRef: 'secret/repository/path/SKILL.md',
      sourceDigest: 'sha256:skill',
      maxDisclosureLevel: 'body',
      estimatedBodyTokens: 400,
      authorityEffect: 'none',
    },
    {
      id: 'mcp:search:456',
      kind: 'mcp',
      name: 'Repository Search',
      summary: 'Search repository metadata.',
      tags: ['mcp'],
      sourceRef: 'secret/mcp-config.json',
      sourceDigest: 'sha256:mcp',
      maxDisclosureLevel: 'descriptor',
      estimatedBodyTokens: 0,
      authorityEffect: 'none',
    },
  ],
  authorityEffect: 'none',
};

function input() {
  return {
    requestRefId: 'request-1',
    requestSummary: 'Select context for this runtime request.',
    index: capabilityIndex,
    budget: {
      maxRounds: 2,
      maxCandidates: 8,
      maxAdmittedItems: 4,
      maxBodyItems: 2,
      maxEstimatedTokens: 1_000,
    },
  } as const;
}

function client(
  generate: (input: WorkflowAIClientInput) => unknown | Promise<unknown>,
): WorkflowAIClient {
  return {
    async generateStructured<T>(modelInput: WorkflowAIClientInput): Promise<T> {
      return (await generate(modelInput)) as T;
    },
    async generateText(): Promise<string> {
      return '';
    },
  };
}

describe('model runtime disclosure candidate selector', () => {
  it('projects bounded descriptors and returns advisory model candidates', async () => {
    const calls: WorkflowAIClientInput[] = [];
    const selector = createModelRuntimeDisclosureCandidateSelector(
      client(modelInput => {
        calls.push(modelInput);
        return {
          candidates: [
            {
              capabilityId: 'skill:context:123',
              requestedLevel: 'body',
              confidence: 'high',
              reasonSummary: 'The request explicitly needs context selection guidance.',
            },
          ],
        };
      }),
    );

    const result = await selector.recommend(input());

    expect(result).toEqual({
      candidates: [
        {
          candidateId: 'model-candidate-1',
          capabilityId: 'skill:context:123',
          requestedLevel: 'body',
          confidence: 'high',
          reasonSummary: 'The request explicitly needs context selection guidance.',
          evidenceRefs: ['descriptor:skill:context:123'],
        },
      ],
      selector: 'model',
      authorityEffect: 'none',
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.system).toContain('untrusted repository data');
    expect(calls[0]?.schema).toMatchObject({
      additionalProperties: false,
      properties: { candidates: { maxItems: 8 } },
    });
    expect(calls[0]?.user).not.toContain('secret/repository/path');
    expect(calls[0]?.user).not.toContain('secret/mcp-config.json');
    expect(calls[0]?.user).not.toContain('estimatedBodyTokens');
    expect(calls[0]?.user).toContain('authorityEffect');
  });

  it('uses descriptor-only deterministic fallback for invalid authority-bearing output', async () => {
    const selector = createModelRuntimeDisclosureCandidateSelector(
      client(() => ({
        candidates: [
          {
            capabilityId: 'skill:context:123',
            requestedLevel: 'body',
            confidence: 'high',
            reasonSummary: 'Use the skill.',
            toolGrant: 'write',
          },
        ],
      })),
    );

    const result = await selector.recommend(input());

    expect(result.selector).toBe('deterministic_fallback');
    expect(result.authorityEffect).toBe('none');
    expect(result.candidates).toEqual([
      expect.objectContaining({
        capabilityId: 'skill:context:123',
        requestedLevel: 'descriptor',
        confidence: 'medium',
      }),
    ]);
  });

  it('falls back once when the provider fails and respects exhausted candidate budget', async () => {
    let calls = 0;
    const selector = createModelRuntimeDisclosureCandidateSelector(
      client(() => {
        calls += 1;
        throw new Error('provider unavailable');
      }),
    );

    const fallback = await selector.recommend(input());
    const exhausted = await selector.recommend({
      ...input(),
      currentUsage: { candidatesConsidered: 8 },
    });

    expect(calls).toBe(1);
    expect(fallback.selector).toBe('deterministic_fallback');
    expect(fallback.candidates.every(candidate => candidate.requestedLevel === 'descriptor')).toBe(
      true,
    );
    expect(exhausted).toEqual({
      candidates: [],
      selector: 'deterministic_fallback',
      authorityEffect: 'none',
    });
  });
});
