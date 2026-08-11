import { describe, expect, it } from 'vitest';
import { RuntimeDisclosureAdmissionPolicy } from '../domain/runtime-context-discovery/index.js';
import { createPlanRuntimeContextDisclosureUseCase } from '../application/use-cases/plan-runtime-context-disclosure-use-case.js';
import type { RecommendRuntimeDisclosureCandidatesInput } from '../application/ports/outbound/runtime-disclosure-candidate-selector.js';

describe('plan runtime context disclosure use case', () => {
  it('coordinates injected discovery and recommendation before deterministic admission', async () => {
    const discoveryInputs: unknown[] = [];
    const selectorInputs: RecommendRuntimeDisclosureCandidatesInput[] = [];
    const useCase = createPlanRuntimeContextDisclosureUseCase({
      discovery: {
        async discover(input) {
          discoveryInputs.push(input);
          return {
            indexDigest: 'sha256:index',
            sourceRevision: 'revision-1',
            descriptors: [
              {
                id: 'skill:context-engineering',
                kind: 'skill',
                name: 'Context Engineering',
                summary: 'Select a bounded context packet.',
                tags: ['context'],
                sourceRef: 'artifacts/agents/agent-operation/skill/context-engineering/SKILL.md',
                sourceDigest: 'sha256:skill',
                maxDisclosureLevel: 'body',
                estimatedBodyTokens: 300,
                authorityEffect: 'none',
              },
            ],
            authorityEffect: 'none',
          };
        },
      },
      selector: {
        async recommend(input) {
          selectorInputs.push(input);
          return {
            candidates: [
              {
                candidateId: 'candidate-1',
                capabilityId: 'skill:context-engineering',
                requestedLevel: 'body',
                confidence: 'high',
                reasonSummary: 'The request needs context selection guidance.',
                evidenceRefs: ['request:1'],
              },
            ],
            selector: 'model',
            authorityEffect: 'none',
          };
        },
      },
      admissionPolicy: new RuntimeDisclosureAdmissionPolicy(),
    });

    const result = await useCase.conduct({
      workspaceRoot: '/workspace',
      requestRefId: 'request-1',
      requestSummary: 'Choose relevant runtime context.',
      sourceRevision: 'revision-1',
      budget: {
        maxRounds: 2,
        maxCandidates: 8,
        maxAdmittedItems: 4,
        maxBodyItems: 2,
        maxEstimatedTokens: 1_000,
      },
    });

    expect(discoveryInputs).toEqual([
      {
        workspaceRoot: '/workspace',
        requestRefId: 'request-1',
        sourceRevision: 'revision-1',
      },
    ]);
    expect(selectorInputs[0]).toMatchObject({
      requestRefId: 'request-1',
      requestSummary: 'Choose relevant runtime context.',
      index: { indexDigest: 'sha256:index', authorityEffect: 'none' },
    });
    expect(result).toMatchObject({
      source: 'report_only',
      authorityEffect: 'none',
      recommendation: { selector: 'model', authorityEffect: 'none' },
      admission: {
        authorityEffect: 'none',
        decisions: [
          {
            decision: 'admitted',
            capabilityId: 'skill:context-engineering',
            level: 'body',
            authorityEffect: 'none',
          },
        ],
      },
    });
  });
});
