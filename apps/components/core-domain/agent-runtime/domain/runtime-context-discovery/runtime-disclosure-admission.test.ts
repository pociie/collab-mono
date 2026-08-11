import { describe, expect, it } from 'vitest';
import {
  RuntimeCapabilityIndex,
  RuntimeDisclosureAdmissionPolicy,
  type RuntimeCapabilityDescriptorSnapshot,
  type RuntimeDisclosureBudgetSnapshot,
  type RuntimeDisclosureCandidate,
} from './index.js';

const budget: RuntimeDisclosureBudgetSnapshot = {
  maxRounds: 2,
  maxCandidates: 8,
  maxAdmittedItems: 4,
  maxBodyItems: 2,
  maxEstimatedTokens: 1_000,
};

function descriptor(
  input: Partial<RuntimeCapabilityDescriptorSnapshot> = {},
): RuntimeCapabilityDescriptorSnapshot {
  return {
    id: 'skill:context-engineering',
    kind: 'skill',
    name: 'Context Engineering',
    summary: 'Select the smallest useful context packet.',
    tags: ['context', 'runtime'],
    sourceRef: 'artifacts/agents/agent-operation/skill/context-engineering/SKILL.md',
    sourceDigest: 'sha256:context-engineering',
    maxDisclosureLevel: 'body',
    estimatedBodyTokens: 400,
    authorityEffect: 'none',
    ...input,
  };
}

function index(
  descriptors: readonly RuntimeCapabilityDescriptorSnapshot[] = [descriptor()],
): RuntimeCapabilityIndex {
  return RuntimeCapabilityIndex.from({
    indexDigest: 'sha256:index',
    sourceRevision: 'revision-1',
    descriptors,
    authorityEffect: 'none',
  });
}

function candidate(input: Partial<RuntimeDisclosureCandidate> = {}): RuntimeDisclosureCandidate {
  return {
    candidateId: 'candidate-1',
    capabilityId: 'skill:context-engineering',
    requestedLevel: 'body',
    confidence: 'high',
    reasonSummary: 'The request asks for context selection.',
    evidenceRefs: ['request:context-selection'],
    ...input,
  };
}

describe('runtime disclosure admission', () => {
  it('admits a known capability without granting runtime authority', () => {
    const admission = new RuntimeDisclosureAdmissionPolicy().admit({
      index: index(),
      budget,
      candidates: [candidate()],
    });

    expect(admission.snapshot()).toEqual({
      decisions: [
        {
          decision: 'admitted',
          candidateId: 'candidate-1',
          capabilityId: 'skill:context-engineering',
          level: 'body',
          sourceRef: 'artifacts/agents/agent-operation/skill/context-engineering/SKILL.md',
          sourceDigest: 'sha256:context-engineering',
          estimatedTokens: 400,
          authorityEffect: 'none',
        },
      ],
      usage: {
        roundsUsed: 1,
        candidatesConsidered: 1,
        admittedItemCount: 1,
        bodyItemCount: 1,
        estimatedTokens: 400,
      },
      authorityEffect: 'none',
    });
  });

  it('rejects unknown ids, unsupported levels, and duplicate capabilities', () => {
    const descriptorOnly = descriptor({
      id: 'agent:curator',
      kind: 'agent',
      sourceRef: 'artifacts/agents/agent-operation/agents/context-curator.yaml',
      sourceDigest: 'sha256:curator',
      maxDisclosureLevel: 'descriptor',
      estimatedBodyTokens: 0,
    });
    const admission = new RuntimeDisclosureAdmissionPolicy().admit({
      index: index([descriptor(), descriptorOnly]),
      budget,
      candidates: [
        candidate({ candidateId: 'unknown', capabilityId: 'skill:unknown' }),
        candidate({ candidateId: 'unsupported', capabilityId: 'agent:curator' }),
        candidate({ candidateId: 'first', requestedLevel: 'descriptor' }),
        candidate({ candidateId: 'duplicate' }),
      ],
    });

    expect(admission.rejected().map(decision => decision.reason)).toEqual([
      'unknown_capability',
      'unsupported_disclosure_level',
      'duplicate_candidate',
    ]);
    expect(admission.admitted().map(decision => decision.candidateId)).toEqual(['first']);
  });

  it('keeps round, candidate, item, body, and token budgets deterministic', () => {
    const second = descriptor({
      id: 'skill:second',
      name: 'Second',
      sourceRef: 'skills/second/SKILL.md',
      sourceDigest: 'sha256:second',
      estimatedBodyTokens: 700,
    });
    const policy = new RuntimeDisclosureAdmissionPolicy();

    expect(
      policy
        .admit({
          index: index(),
          budget,
          candidates: [candidate()],
          currentUsage: { roundsUsed: 2 },
        })
        .rejected()[0]?.reason,
    ).toBe('round_budget_exhausted');

    expect(
      policy
        .admit({
          index: index([descriptor(), second]),
          budget: { ...budget, maxCandidates: 1 },
          candidates: [
            candidate({ requestedLevel: 'descriptor' }),
            candidate({
              candidateId: 'candidate-2',
              capabilityId: 'skill:second',
              requestedLevel: 'descriptor',
            }),
          ],
        })
        .rejected()[0]?.reason,
    ).toBe('candidate_budget_exhausted');

    expect(
      policy
        .admit({
          index: index(),
          budget: { ...budget, maxAdmittedItems: 0 },
          candidates: [candidate({ requestedLevel: 'descriptor' })],
        })
        .rejected()[0]?.reason,
    ).toBe('admitted_item_budget_exhausted');

    expect(
      policy
        .admit({
          index: index(),
          budget: { ...budget, maxBodyItems: 0 },
          candidates: [candidate()],
        })
        .rejected()[0]?.reason,
    ).toBe('body_item_budget_exhausted');

    expect(
      policy
        .admit({
          index: index(),
          budget: { ...budget, maxEstimatedTokens: 399 },
          candidates: [candidate()],
        })
        .rejected()[0]?.reason,
    ).toBe('token_budget_exhausted');
  });

  it('does not reload an equal or lower disclosure level', () => {
    const admission = new RuntimeDisclosureAdmissionPolicy().admit({
      index: index(),
      budget,
      candidates: [candidate({ requestedLevel: 'descriptor' })],
      previouslyDisclosed: [{ capabilityId: 'skill:context-engineering', level: 'body' }],
    });

    expect(admission.rejected()[0]?.reason).toBe('already_disclosed');
  });

  it('isolates descriptor and admission snapshots from mutation', () => {
    const source = descriptor();
    const capabilityIndex = index([source]);
    (source as unknown as { tags: string[] }).tags = ['mutated'];

    const firstIndexSnapshot = capabilityIndex.snapshot();
    (firstIndexSnapshot.descriptors[0]?.tags as string[]).push('external-mutation');
    expect(capabilityIndex.snapshot().descriptors[0]?.tags).toEqual(['context', 'runtime']);

    const admission = new RuntimeDisclosureAdmissionPolicy().admit({
      index: capabilityIndex,
      budget,
      candidates: [candidate()],
    });
    const firstAdmissionSnapshot = admission.snapshot();
    (firstAdmissionSnapshot.decisions as unknown[]).push({ decision: 'mutated' });
    (firstAdmissionSnapshot.usage as { estimatedTokens: number }).estimatedTokens = 99_999;

    expect(admission.snapshot().decisions).toHaveLength(1);
    expect(admission.snapshot().usage.estimatedTokens).toBe(400);
  });

  it('rejects descriptors that exceed the bounded model-context contract', () => {
    expect(() => index([descriptor({ summary: 'x'.repeat(401) })])).toThrow(
      'descriptor summary exceeds 400 characters',
    );
  });
});
