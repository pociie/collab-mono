import { describe, expect, it } from 'vitest';

import {
  EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER,
  EXECUTION_MODE_TRANSITION_READINESS_OUTCOMES,
  EXECUTION_MODE_TRANSITION_READINESS_POLICY_CODES,
  ExecutionModeTransitionReadinessPolicy,
  ExecutionModeTransitionReadinessPolicyError,
  type ExecutionModeReassessmentPrimaryMode,
} from '../domain/execution-routing/index.js';

const policy = new ExecutionModeTransitionReadinessPolicy();

describe('execution-mode transition readiness policy', () => {
  it('publishes the exact frozen five-outcome and policy-code vocabularies', () => {
    expect(EXECUTION_MODE_TRANSITION_READINESS_OUTCOMES).toEqual([
      'allow',
      'degraded',
      'require_context',
      'require_approval',
      'blocked',
    ]);
    expect(EXECUTION_MODE_TRANSITION_READINESS_POLICY_CODES).toContain('transition_not_adjacent');
    expect(Object.isFrozen(EXECUTION_MODE_TRANSITION_READINESS_OUTCOMES)).toBe(true);
    expect(Object.isFrozen(EXECUTION_MODE_TRANSITION_READINESS_POLICY_CODES)).toBe(true);
  });

  it('implements the exact five-mode stay/adjacent-promotion lattice', () => {
    for (const [currentRank, currentMode] of EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER.entries()) {
      for (const [targetRank, targetMode] of EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER.entries()) {
        const result = policy.evaluate(readinessInput(currentMode, targetMode));
        const allowed = targetRank === currentRank || targetRank === currentRank + 1;

        if (allowed) {
          expect(result).toMatchObject({
            outcome: 'allow',
            policyCode: 'transition_ready',
            currentMode,
            targetMode,
            decisionAction: targetRank === currentRank ? 'stay' : 'promote_adjacent',
          });
        } else {
          expect(result).toMatchObject({
            outcome: 'blocked',
            policyCode: 'transition_not_adjacent',
            currentMode,
            targetMode,
            requiredActionRefs: expect.arrayContaining([
              'decision:transition_readiness.transition_not_adjacent',
            ]),
          });
        }
      }
    }
  });

  it.each([
    [
      'degraded',
      'degraded',
      'transition_ready_degraded',
      ['action:provide_observable_request_shape'],
    ],
    [
      'require_context',
      'require_context',
      'candidate_context_required',
      ['checkpoint:context_sufficient'],
    ],
    [
      'require_approval',
      'require_approval',
      'candidate_approval_required',
      ['capability:tool_calling:owner_approval_required'],
    ],
    [
      'blocked',
      'blocked',
      'candidate_blocked',
      [
        'action:reduce_requested_scope',
        'capability:worker_delegation:required_denied',
        'checkpoint:budget_available',
      ],
    ],
  ] as const)(
    'preserves integration-shaped candidate outcome %s and its required actions',
    (candidateOutcome, outcome, policyCode, requiredActionRefs) => {
      const input = readinessInput('single_task', 'loop');
      input.candidateEnvelope.outcome = candidateOutcome;
      input.candidateEnvelope.requiredActionRefs = [...requiredActionRefs, ...requiredActionRefs];

      expect(policy.evaluate(input)).toMatchObject({
        outcome,
        policyCode,
        requiredActionRefs,
        fullCompletionClaim: 'prohibited',
        authorityEffect: 'none',
        runtimeEffect: 'none',
        zeroGrant: true,
        hardSafety: 'preserved',
        finalEdgeEnforcement: 'required',
      });
    },
  );

  it.each([
    ['currentEnvelope.sessionRef', 'session:other', 'envelope_session_mismatch'],
    ['candidateEnvelope.sessionRef', 'session:other', 'envelope_session_mismatch'],
    ['executionContext.sessionRef', 'session:other', 'envelope_session_mismatch'],
    [
      'executionContext.envelopeDecisionRef',
      'decision:other-envelope',
      'execution_context_mismatch',
    ],
    ['executionContext.currentMode', 'investigation', 'execution_context_mismatch'],
    ['checkpoint.sessionRef', 'session:other', 'checkpoint_session_mismatch'],
    ['checkpoint.executionContextRef', 'context:other', 'checkpoint_context_mismatch'],
  ] as const)('fails closed for causal mismatch %s', (path, value, policyCode) => {
    const input = readinessInput();
    setPath(input, path, value);

    expect(policy.evaluate(input)).toMatchObject({ outcome: 'blocked', policyCode });
  });

  it('requires a freshly resolved candidate envelope decision', () => {
    const input = readinessInput();
    input.candidateEnvelope.envelopeDecisionRef = input.currentEnvelope.envelopeDecisionRef;

    expect(policy.evaluate(input)).toMatchObject({
      outcome: 'blocked',
      policyCode: 'candidate_envelope_not_fresh',
    });
  });

  it.each([
    ['resolutionCheckpointRef', 'lifecycle:checkpoint.old'],
    ['resolutionSessionRevision', 6],
    ['resolutionProjectionRevision', 6],
  ] as const)('blocks distinct stale candidate freshness fact %s', (key, value) => {
    const input = readinessInput();
    input.candidateEnvelope[key] = value as never;

    expect(policy.evaluate(input)).toMatchObject({
      outcome: 'blocked',
      policyCode: 'candidate_envelope_not_fresh',
    });
  });

  it('accepts candidate freshness bound to the exact checkpoint and revisions', () => {
    expect(policy.evaluate(readinessInput())).toMatchObject({
      outcome: 'allow',
      policyCode: 'transition_ready',
    });
  });

  it.each([
    'resolutionCheckpointRef',
    'resolutionSessionRevision',
    'resolutionProjectionRevision',
  ] as const)('blocks missing candidate freshness fact %s', key => {
    const input = readinessInput();
    delete (input.candidateEnvelope as Record<string, unknown>)[key];

    expect(policy.evaluate(input)).toMatchObject({
      outcome: 'blocked',
      policyCode: 'candidate_envelope_not_fresh',
    });
  });

  it('fails closed for extra, malformed, accessor, and proxy candidate freshness material', () => {
    const withExtra = readinessInput();
    (withExtra.candidateEnvelope as Record<string, unknown>).resolutionTimestamp = 42;
    expectInvalid(withExtra, 'candidate_envelope_invalid');

    const malformed = readinessInput();
    malformed.candidateEnvelope.resolutionSessionRevision = '7' as never;
    expect(policy.evaluate(malformed)).toMatchObject({
      outcome: 'blocked',
      policyCode: 'candidate_envelope_not_fresh',
    });

    let getterInvocations = 0;
    const withAccessor = readinessInput();
    Object.defineProperty(withAccessor.candidateEnvelope, 'resolutionCheckpointRef', {
      enumerable: true,
      get() {
        getterInvocations += 1;
        return 'lifecycle:checkpoint.accepted';
      },
    });
    expectInvalid(withAccessor, 'candidate_envelope_invalid');

    const withProxy = readinessInput();
    withProxy.candidateEnvelope = new Proxy(withProxy.candidateEnvelope, {
      ownKeys() {
        throw new Error('caller trap content');
      },
    });
    expectInvalid(withProxy, 'candidate_envelope_invalid');
    expect(getterInvocations).toBe(0);
  });

  it.each([
    ['checkpoint.acceptance', 'rejected', 'checkpoint_not_accepted'],
    ['checkpoint.safety', 'unsafe', 'checkpoint_not_safe'],
    ['checkpoint.checkpointKind', 'delivery', 'checkpoint_terminal'],
    ['checkpoint.checkpointKind', 'close', 'checkpoint_terminal'],
  ] as const)('fails closed at an unaccepted transition boundary %s', (path, value, policyCode) => {
    const input = readinessInput();
    setPath(input, path, value);

    expect(policy.evaluate(input)).toMatchObject({ outcome: 'blocked', policyCode });
  });

  it.each([
    ['currentSessionRevision', 8, 'session_revision_stale'],
    ['expectedSessionRevision', 8, 'session_revision_stale'],
    ['checkpoint.sessionRevision', 8, 'session_revision_stale'],
    ['currentProjectionRevision', 8, 'projection_revision_stale'],
    ['expectedProjectionRevision', 8, 'projection_revision_stale'],
    ['checkpoint.projectionRevision', 8, 'projection_revision_stale'],
  ] as const)('fails closed for stale revision fact %s', (path, value, policyCode) => {
    const input = readinessInput();
    setPath(input, path, value);

    expect(policy.evaluate(input)).toMatchObject({ outcome: 'blocked', policyCode });
  });

  it('sorts, deduplicates, and deeply freezes all returned collections', () => {
    const input = readinessInput();
    input.evidenceRefs = ['evidence:z', 'evidence:a', 'evidence:a'];
    input.checkpoint.evidenceRefs = ['evidence:checkpoint', 'evidence:a'];

    const result = policy.evaluate(input);

    expect(result.evidenceRefs).toEqual(['evidence:a', 'evidence:checkpoint', 'evidence:z']);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.evidenceRefs)).toBe(true);
    expect(Object.isFrozen(result.requiredActionRefs)).toBe(true);
  });

  it('rejects extra keys, symbols, accessors, custom prototypes, cycles, and sparse arrays', () => {
    const withExtra = readinessInput() as Record<string, unknown>;
    withExtra.reason = 'caller supplied content';
    expectInvalid(withExtra, 'material_invalid');

    const withSymbol = readinessInput() as Record<PropertyKey, unknown>;
    withSymbol[Symbol('hidden')] = 'hidden';
    expectInvalid(withSymbol, 'material_invalid');

    let getterInvocations = 0;
    const withAccessor = readinessInput();
    Object.defineProperty(withAccessor.currentEnvelope, 'selectedMode', {
      enumerable: true,
      get() {
        getterInvocations += 1;
        return 'communication';
      },
    });
    expectInvalid(withAccessor, 'current_envelope_invalid');
    expect(getterInvocations).toBe(0);

    const withPrototype = readinessInput();
    Object.setPrototypeOf(withPrototype.executionContext, { inherited: true });
    expectInvalid(withPrototype, 'execution_context_invalid');

    const withCycle = readinessInput();
    withCycle.currentEnvelope = withCycle as unknown as ReturnType<typeof currentEnvelope>;
    expectInvalid(withCycle, 'current_envelope_invalid');

    const withSparseArray = readinessInput();
    withSparseArray.evidenceRefs = new Array(2) as string[];
    withSparseArray.evidenceRefs[1] = 'evidence:present';
    expectInvalid(withSparseArray, 'evidence_invalid');
  });

  it('fails closed on hostile proxy traps without invoking caller getters', () => {
    let getterInvocations = 0;
    const target = readinessInput();
    Object.defineProperty(target, 'content', {
      configurable: true,
      get() {
        getterInvocations += 1;
        return 'never read';
      },
    });
    const hostile = new Proxy(target, {
      ownKeys() {
        throw new Error('caller trap content');
      },
    });

    expectInvalid(hostile, 'material_invalid');
    expect(getterInvocations).toBe(0);
  });

  it('rejects secret-shaped references with stable no-echo errors', () => {
    const input = readinessInput();
    input.candidateEnvelope.envelopeDecisionRef = 'decision:api-key-live-value';

    try {
      policy.evaluate(input);
      throw new Error('expected policy failure');
    } catch (error) {
      expect(error).toBeInstanceOf(ExecutionModeTransitionReadinessPolicyError);
      expect((error as ExecutionModeTransitionReadinessPolicyError).reason).toBe(
        'candidate_envelope_invalid',
      );
      expect(String(error)).not.toContain('api-key-live-value');
    }
  });

  it('rejects invalid and secret-shaped required-action refs without echo', () => {
    const invalidNamespace = readinessInput();
    invalidNamespace.candidateEnvelope.outcome = 'require_approval';
    invalidNamespace.candidateEnvelope.requiredActionRefs = ['approval:candidate.required'];
    expectInvalid(invalidNamespace, 'candidate_envelope_invalid');

    const secretShaped = readinessInput();
    secretShaped.candidateEnvelope.outcome = 'degraded';
    secretShaped.candidateEnvelope.requiredActionRefs = ['action:api-key-live-value'];
    try {
      policy.evaluate(secretShaped);
      throw new Error('expected policy failure');
    } catch (error) {
      expect(error).toBeInstanceOf(ExecutionModeTransitionReadinessPolicyError);
      expect((error as ExecutionModeTransitionReadinessPolicyError).reason).toBe(
        'candidate_envelope_invalid',
      );
      expect(String(error)).not.toContain('api-key-live-value');
    }
  });
});

function readinessInput(
  currentMode: ExecutionModeReassessmentPrimaryMode = 'single_task',
  targetMode: ExecutionModeReassessmentPrimaryMode = 'loop',
) {
  return {
    currentEnvelope: currentEnvelope(currentMode),
    executionContext: {
      executionContextRef: 'context:execution.current',
      sessionRef: 'session:transition.current',
      envelopeDecisionRef: 'decision:envelope.current',
      currentMode,
    },
    checkpoint: {
      checkpointRef: 'lifecycle:checkpoint.accepted',
      checkpointKind: 'validation',
      acceptance: 'accepted',
      safety: 'safe',
      sessionRef: 'session:transition.current',
      executionContextRef: 'context:execution.current',
      sessionRevision: 7,
      projectionRevision: 7,
      evidenceRefs: ['evidence:checkpoint.accepted'],
    },
    candidateEnvelope: {
      envelopeDecisionRef: 'decision:envelope.candidate',
      sessionRef: 'session:transition.current',
      resolutionCheckpointRef: 'lifecycle:checkpoint.accepted',
      resolutionSessionRevision: 7,
      resolutionProjectionRevision: 7,
      outcome: 'effective',
      selectedMode: targetMode,
      requiredActionRefs: [] as string[],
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
    evidenceRefs: ['evidence:transition.request'],
  };
}

function currentEnvelope(selectedMode: ExecutionModeReassessmentPrimaryMode) {
  return {
    envelopeDecisionRef: 'decision:envelope.current',
    sessionRef: 'session:transition.current',
    outcome: 'effective',
    selectedMode,
    requiredActionRefs: [] as string[],
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  };
}

function setPath(target: unknown, path: string, value: unknown): void {
  const [owner, key] = path.split('.');
  if (key === undefined) {
    (target as Record<string, unknown>)[owner!] = value;
    return;
  }
  ((target as Record<string, unknown>)[owner!] as Record<string, unknown>)[key] = value;
}

function expectInvalid(
  input: unknown,
  reason: ExecutionModeTransitionReadinessPolicyError['reason'],
): void {
  expect(() => policy.evaluate(input)).toThrowError(
    expect.objectContaining({ name: 'ExecutionModeTransitionReadinessPolicyError', reason }),
  );
}
