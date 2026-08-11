import { describe, expect, it, vi } from 'vitest';

import { EvaluateExecutionModeTransitionReadinessUseCase } from '../application/evaluate-execution-mode-transition-readiness.js';
import type { EvaluateExecutionModeTransitionReadiness } from '../application/ports/inbound/evaluate-execution-mode-transition-readiness.js';
import {
  ExecutionModeTransitionReadinessPolicy,
  type ExecutionModeTransitionReadinessDecisionSnapshot,
  type ExecutionModeTransitionReadinessInput,
} from '../domain/execution-routing/index.js';
import { runtimeOpaqueReferenceFrom } from '../domain/reference/runtime-opaque-reference.js';

describe('evaluate execution-mode transition readiness use case', () => {
  it('is a thin inbound boundary over the pure transition-readiness policy', () => {
    const useCase: EvaluateExecutionModeTransitionReadiness =
      new EvaluateExecutionModeTransitionReadinessUseCase();

    expect(useCase.conduct(input())).toMatchObject({
      outcome: 'allow',
      policyCode: 'transition_ready',
      currentMode: 'single_task',
      targetMode: 'loop',
      decisionAction: 'promote_adjacent',
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
    });
  });

  it('delegates once without reconstructing authority or performing effects', () => {
    const expected: ExecutionModeTransitionReadinessDecisionSnapshot = Object.freeze({
      outcome: 'blocked',
      policyCode: 'candidate_blocked',
      requiredActionRefs: Object.freeze([runtimeOpaqueReferenceFrom('decision:stop')]),
      evidenceRefs: Object.freeze([runtimeOpaqueReferenceFrom('evidence:delegated')]),
      fullCompletionClaim: 'prohibited',
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
    const evaluate = vi.fn(() => expected);
    const useCase = new EvaluateExecutionModeTransitionReadinessUseCase({ evaluate });
    const material = input();

    expect(useCase.conduct(material)).toBe(expected);
    expect(evaluate).toHaveBeenCalledOnce();
    expect(evaluate).toHaveBeenCalledWith(material);
  });

  it('does not mutate caller material', () => {
    const material = input();
    const before = structuredClone(material);

    new EvaluateExecutionModeTransitionReadinessUseCase(
      new ExecutionModeTransitionReadinessPolicy(),
    ).conduct(material);

    expect(material).toEqual(before);
  });
});

function input(): ExecutionModeTransitionReadinessInput {
  const ref = runtimeOpaqueReferenceFrom;
  return {
    currentEnvelope: {
      envelopeDecisionRef: ref('decision:envelope.current'),
      sessionRef: ref('session:transition.current'),
      outcome: 'effective',
      selectedMode: 'single_task',
      requiredActionRefs: [],
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    },
    executionContext: {
      executionContextRef: ref('context:execution.current'),
      sessionRef: ref('session:transition.current'),
      envelopeDecisionRef: ref('decision:envelope.current'),
      currentMode: 'single_task',
    },
    checkpoint: {
      checkpointRef: ref('lifecycle:checkpoint.accepted'),
      checkpointKind: 'validation',
      acceptance: 'accepted',
      safety: 'safe',
      sessionRef: ref('session:transition.current'),
      executionContextRef: ref('context:execution.current'),
      sessionRevision: 7,
      projectionRevision: 7,
      evidenceRefs: [ref('evidence:checkpoint.accepted')],
    },
    candidateEnvelope: {
      envelopeDecisionRef: ref('decision:envelope.candidate'),
      sessionRef: ref('session:transition.current'),
      resolutionCheckpointRef: ref('lifecycle:checkpoint.accepted'),
      resolutionSessionRevision: 7,
      resolutionProjectionRevision: 7,
      outcome: 'effective',
      selectedMode: 'loop',
      requiredActionRefs: [],
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    },
    currentSessionRevision: 7,
    expectedSessionRevision: 7,
    currentProjectionRevision: 7,
    expectedProjectionRevision: 7,
    evidenceRefs: [ref('evidence:transition.request')],
  };
}
