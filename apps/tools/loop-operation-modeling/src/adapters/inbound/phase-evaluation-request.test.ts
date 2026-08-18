import { describe, expect, it } from 'vitest';

import { parsePhaseEvaluationRequest, toPhaseTransitionRequest } from './phase-evaluation-request.js';

const digest = (character: string): string => `sha256:${character.repeat(64)}`;

const request = () => ({
  kind: 'loop-operation-phase-evaluation-request/v1',
  schemaVersion: 1,
  targetRevisionRef: `git-object:${'0'.repeat(40)}`,
  candidate: { from: 'planned', to: 'ready' },
  evidence: {
    authority: { satisfied: true, evidenceRevision: digest('a'), reason: 'authority current' },
    approval: { satisfied: true, evidenceRevision: digest('b'), reason: 'approval current' },
    settlement: { satisfied: true, evidenceRevision: digest('c'), reason: 'settlement current' },
    evidenceFreshness: { satisfied: true, evidenceRevision: digest('d'), reason: 'evidence current' },
  },
});

describe('parsePhaseEvaluationRequest', () => {
  it('maps the closed portable request to typed domain evidence', () => {
    const document = parsePhaseEvaluationRequest(JSON.stringify(request()));
    const mapped = toPhaseTransitionRequest(document);

    expect(mapped.from).toBe('planned');
    expect(mapped.to).toBe('ready');
    expect(mapped.authority.kind).toBe('authority');
    expect(mapped.evidenceFreshness.kind).toBe('evidence_freshness');
    expect(mapped.approval.evidenceRevision.value).toBe(digest('b'));
  });

  it.each([
    [() => ({ ...request(), unexpected: true }), /closed v1 shape/u],
    [() => ({ ...request(), targetRevisionRef: 'file:///Users/example/private' }), /local locator/u],
    [
      () => ({
        ...request(),
        evidence: { ...request().evidence, authority: { ...request().evidence.authority, reason: 'read C:/private/state' } },
      }),
      /local locator/u,
    ],
    [
      () => ({
        ...request(),
        evidence: { ...request().evidence, authority: { ...request().evidence.authority, evidenceRevision: 'latest' } },
      }),
      /invalid evidence revision/u,
    ],
    [() => ({ ...request(), candidate: { from: 'planned', to: 'unknown' } }), /known phase state/u],
  ])('rejects invalid or non-portable request documents', (mutate, message) => {
    expect(() => parsePhaseEvaluationRequest(JSON.stringify(mutate()))).toThrow(message);
  });
});
