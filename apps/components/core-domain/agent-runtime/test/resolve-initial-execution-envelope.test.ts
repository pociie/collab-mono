import { describe, expect, it } from 'vitest';

import { ResolveInitialExecutionEnvelopeUseCase } from '../application/resolve-initial-execution-envelope.js';
import type { ResolveInitialExecutionEnvelope } from '../application/ports/inbound/resolve-initial-execution-envelope.js';
import { RuntimeInitialModeAssessmentPolicy } from '../domain/execution-mode/index.js';
import { decideCapabilityOwnerHardSafety } from '../domain/execution-routing/index.js';

describe('resolve initial execution envelope use case', () => {
  it('stays a thin inbound application boundary over the deterministic domain policy', () => {
    const useCase: ResolveInitialExecutionEnvelope = new ResolveInitialExecutionEnvelopeUseCase();
    const initialModeAssessment = new RuntimeInitialModeAssessmentPolicy().assess({
      signals: [
        {
          kind: 'clarification_or_explanation',
          originKind: 'explicit_user_request',
          evidenceRef: 'evidence:application-envelope',
        },
      ],
    });
    const capabilityOwnerDecision = decideCapabilityOwnerHardSafety({
      sliceRef: 'slice:application-envelope',
      boundedOutcomeRef: 'outcome:application-envelope',
      requestFacts: [],
      ownerDecisionFacts: [],
      hardSafetyFacts: [],
      evaluationEvidenceRefs: ['evidence:application-owner-decision'],
    });

    const result = useCase.conduct({
      initialModeAssessment,
      capabilityOwnerDecision,
      budgetAvailability: {
        contextTokenBudget: 4_000,
        costBudget: 1,
        workerBudget: 0,
        retryBudget: 0,
        loopBudget: 0,
        parallelismBudget: 1,
      },
    });

    expect(result).toMatchObject({
      outcome: 'effective',
      selectedMode: 'communication',
      budget: {
        contextTokenBudget: 4_000,
        costBudget: 1,
        workerBudget: 0,
        retryBudget: 0,
        loopBudget: 0,
        parallelismBudget: 1,
      },
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  });
});
