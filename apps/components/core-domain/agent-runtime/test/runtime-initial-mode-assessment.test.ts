import { describe, expect, it } from 'vitest';

import { AssessInitialRuntimeModeUseCase } from '../application/assess-initial-runtime-mode.js';
import type { AssessInitialRuntimeMode } from '../application/ports/inbound/assess-initial-runtime-mode.js';
import {
  RuntimeInitialModeAssessmentError,
  RuntimeInitialModeAssessmentPolicy,
  RUNTIME_INITIAL_MODE_SELECTION_EVIDENCE_NAMESPACES,
  validateRuntimeInitialModeAssessmentSnapshot,
  type HiddenReasoningAvailabilityStatus,
  type RuntimeInitialModeSignalKind,
} from '../domain/execution-mode/index.js';

const policy = new RuntimeInitialModeAssessmentPolicy();

describe('runtime initial mode assessment', () => {
  it('owns an explicit observable selection-evidence namespace contract', () => {
    expect(RUNTIME_INITIAL_MODE_SELECTION_EVIDENCE_NAMESPACES).toEqual([
      'content',
      'decision',
      'evidence',
      'human',
      'lifecycle',
      'observation',
      'request',
      'tool',
      'validation',
    ]);
    expect(Object.isFrozen(RUNTIME_INITIAL_MODE_SELECTION_EVIDENCE_NAMESPACES)).toBe(true);
  });

  it.each([
    ['clarification_or_explanation', 'communication'],
    ['sourced_inspection_required', 'investigation'],
    ['bounded_effect_required', 'single_task'],
    ['checkpointed_iteration_required', 'loop'],
    ['independent_assignments_required', 'orchestration'],
  ] as const)('selects %s as %s from observable evidence', (kind, selectedInitialMode) => {
    const decision = policy.assess({ signals: [signal(kind)] });

    expect(decision).toMatchObject({
      status: 'candidate_selected',
      selectedInitialMode,
      candidateDisposition: 'not_provided',
      selectionEvidenceRefs: [`evidence:${kind}`],
      selectionSource: 'deterministic_observable_signals',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  });

  it('requires an explicitly selected session subject for session control', () => {
    const decision = policy.assess({
      signals: [
        {
          ...signal('selected_session_control_requested'),
          subjectRef: 'session:opaque-selected',
        },
      ],
    });

    expect(decision).toMatchObject({
      status: 'candidate_selected',
      selectedInitialMode: 'session_control',
      reason: 'explicit_selected_session_control',
    });
    expect(() =>
      policy.assess({ signals: [signal('selected_session_control_requested')] }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'signal_material_invalid',
        wouldBlock: true,
      }),
    );
  });

  it('uses deterministic structural precedence for cumulative observable signals', () => {
    const decision = policy.assess({
      signals: [
        signal('bounded_effect_required'),
        signal('checkpointed_iteration_required'),
        signal('independent_assignments_required'),
      ],
    });

    expect(decision).toMatchObject({
      status: 'candidate_selected',
      selectedInitialMode: 'orchestration',
      reason: 'observable_orchestration_shape',
    });
    expect(decision.selectionEvidenceRefs).toEqual([
      'evidence:bounded_effect_required',
      'evidence:checkpointed_iteration_required',
      'evidence:independent_assignments_required',
    ]);
  });

  it('does not let an AI candidate grant a broader participation shape', () => {
    const decision = policy.assess({
      signals: [signal('clarification_or_explanation')],
      candidate: {
        mode: 'orchestration',
        producer: 'model_explicit_output',
        confidence: 0.99,
        evidenceRefs: ['candidate:model-output'],
      },
    });

    expect(decision).toMatchObject({
      status: 'candidate_selected',
      selectedInitialMode: 'communication',
      candidateMode: 'orchestration',
      candidateDisposition: 'overridden_by_observable_signals',
      candidateEvidenceRefs: ['candidate:model-output'],
      selectionEvidenceRefs: ['evidence:clarification_or_explanation'],
      zeroGrant: true,
    });
  });

  it('requires context when a candidate has no observable request-shape evidence', () => {
    const decision = policy.assess({
      signals: [],
      candidate: {
        mode: 'single_task',
        producer: 'provider_reasoning_summary',
        confidence: 0.8,
        evidenceRefs: ['candidate:summary-ref'],
      },
    });

    expect(decision).toEqual(
      expect.objectContaining({
        status: 'require_context',
        fallbackMode: 'communication',
        candidateMode: 'single_task',
        candidateDisposition: 'insufficient_observable_evidence',
        selectionEvidenceRefs: [],
        requiredActions: ['provide_observable_request_shape'],
      }),
    );
  });

  it.each([
    'not_exposed_by_provider',
    'unavailable',
    'withheld_by_provider',
    'capture_not_supported',
  ] as const satisfies readonly HiddenReasoningAvailabilityStatus[])(
    'records hidden reasoning status %s only as excluded evidence',
    availabilityStatus => {
      const decision = policy.assess({
        signals: [
          {
            kind: 'hidden_reasoning_unavailable',
            originKind: 'hidden_reasoning_availability',
            evidenceRef: `reasoning:${availabilityStatus}`,
            availabilityStatus,
          },
        ],
        candidate: {
          mode: 'loop',
          producer: 'agent',
          confidence: 0.7,
          evidenceRefs: ['candidate:agent-ref'],
        },
      });

      expect(decision).toMatchObject({
        status: 'require_context',
        fallbackMode: 'communication',
        excludedEvidenceRefs: [`reasoning:${availabilityStatus}`],
        selectionEvidenceRefs: [],
      });
    },
  );

  it('keeps provider-exposed reasoning distinct and advisory to observable selection', () => {
    const decision = policy.assess({
      signals: [
        signal('sourced_inspection_required'),
        {
          ...signal('sourced_inspection_required'),
          originKind: 'provider_exposed_reasoning_trace',
          evidenceRef: 'reasoning:typed-trace-signal',
        },
      ],
      candidate: {
        mode: 'investigation',
        producer: 'provider_exposed_reasoning_trace',
        confidence: 0.75,
        evidenceRefs: ['reasoning:trace-ref'],
      },
    });

    expect(decision).toMatchObject({
      status: 'candidate_selected',
      selectedInitialMode: 'investigation',
      candidateDisposition: 'agrees_with_observable_selection',
      candidateEvidenceRefs: ['reasoning:trace-ref'],
      advisoryEvidenceRefs: ['reasoning:typed-trace-signal'],
      selectionEvidenceRefs: ['evidence:sourced_inspection_required'],
    });
  });

  it('does not select a mode from provider reasoning without observable authority', () => {
    const decision = policy.assess({
      signals: [
        {
          ...signal('checkpointed_iteration_required'),
          originKind: 'provider_reasoning_summary',
          evidenceRef: 'reasoning:summary-signal',
        },
      ],
    });

    expect(decision).toMatchObject({
      status: 'require_context',
      fallbackMode: 'communication',
      selectionEvidenceRefs: [],
      advisoryEvidenceRefs: ['reasoning:summary-signal'],
    });
  });

  it('fails unresolved when explicit ambiguity accompanies a selectable signal', () => {
    const decision = policy.assess({
      signals: [signal('bounded_effect_required'), signal('ambiguous_request')],
    });

    expect(decision).toMatchObject({
      status: 'require_context',
      fallbackMode: 'communication',
      reason: 'observable_shape_ambiguous',
      selectionEvidenceRefs: [],
    });
  });

  it('records advisory ambiguity without allowing it to veto observable selection', () => {
    const decision = policy.assess({
      signals: [
        signal('bounded_effect_required'),
        {
          ...signal('ambiguous_request'),
          originKind: 'provider_reasoning_summary',
          evidenceRef: 'reasoning:advisory-ambiguity',
        },
      ],
    });

    expect(decision).toMatchObject({
      status: 'candidate_selected',
      selectedInitialMode: 'single_task',
      selectionEvidenceRefs: ['evidence:bounded_effect_required'],
      advisoryEvidenceRefs: ['reasoning:advisory-ambiguity'],
    });
  });

  it('canonicalizes reference order independently of signal order', () => {
    const first = policy.assess({
      signals: [signal('checkpointed_iteration_required'), signal('bounded_effect_required')],
    });
    const second = policy.assess({
      signals: [signal('bounded_effect_required'), signal('checkpointed_iteration_required')],
    });

    expect(first.selectionEvidenceRefs).toEqual(second.selectionEvidenceRefs);
    expect(first.selectionEvidenceRefs).toEqual([
      'evidence:bounded_effect_required',
      'evidence:checkpointed_iteration_required',
    ]);
  });

  it('owns validation of its emitted snapshot contract and preserves content reference parity', () => {
    const assessment = policy.assess({
      signals: [
        {
          ...signal('bounded_effect_required'),
          evidenceRef: 'content:request-abcdef',
        },
      ],
    });

    expect(validateRuntimeInitialModeAssessmentSnapshot(structuredClone(assessment))).toEqual(
      assessment,
    );
    expect(policy.validateSnapshot(structuredClone(assessment))).toEqual(assessment);

    const forged = structuredClone(assessment) as unknown as MutableAssessment;
    forged.reason = 'observable_loop_shape';
    expect(() => validateRuntimeInitialModeAssessmentSnapshot(forged)).toThrowError(
      expect.objectContaining({ reason: 'snapshot_material_invalid' }),
    );
  });

  it.each([
    'evidence:systemPrompt-private',
    'evidence:APIKey-private',
    'candidate:credentialPayload-private',
    'reasoning:provider-advisory',
    'reasoning:hidden-unavailable',
    'candidate:mode-proposal',
  ])('rejects snapshot pseudo-refs without echoing camel/acronym bypasses: %s', reference => {
    const assessment = structuredClone(
      policy.assess({ signals: [signal('bounded_effect_required')] }),
    ) as unknown as MutableAssessment;
    assessment.selectionEvidenceRefs = [reference];

    let error: unknown;
    try {
      validateRuntimeInitialModeAssessmentSnapshot(assessment);
    } catch (caught) {
      error = caught;
    }
    expect(error).toMatchObject({ reason: 'snapshot_material_invalid' });
    expect(String(error)).not.toContain(reference);
  });

  it.each([
    'reasoning:provider-advisory',
    'reasoning:hidden-unavailable',
    'candidate:mode-proposal',
  ])('rejects non-observable evidence roles on selectable input signals: %s', reference => {
    let error: unknown;
    try {
      policy.assess({
        signals: [
          {
            ...signal('bounded_effect_required'),
            evidenceRef: reference,
          },
        ],
      });
    } catch (caught) {
      error = caught;
    }
    expect(error).toMatchObject({
      name: 'RuntimeInitialModeAssessmentError',
      reason: 'signal_material_invalid',
      wouldBlock: true,
    });
    expect(String(error)).not.toContain(reference);
  });

  it.each([
    'raw prompt with credential=fixture-not-real',
    'credential:fixture-not-real',
    'evidence:systemprompt-private',
    'evidence:rawcontent-private',
    'evidence:authorizationheader-private',
  ])('rejects non-opaque reference material without echoing it: %s', rawContent => {
    try {
      policy.assess({
        signals: [
          {
            ...signal('bounded_effect_required'),
            evidenceRef: rawContent,
          },
        ],
      });
      throw new Error('expected typed rejection');
    } catch (error) {
      expect(error).toMatchObject({
        name: 'RuntimeInitialModeAssessmentError',
        reason: 'signal_material_invalid',
        wouldBlock: true,
      });
      expect((error as Error).message).not.toContain(rawContent);
    }
  });

  it('deeply freezes its value-safe decision projection', () => {
    const decision = policy.assess({
      signals: [signal('bounded_effect_required')],
      candidate: {
        mode: 'single_task',
        producer: 'human',
        confidence: 1,
        evidenceRefs: ['candidate:human-ref'],
      },
    });

    expect(Object.isFrozen(decision)).toBe(true);
    expect(Object.isFrozen(decision.candidateEvidenceRefs)).toBe(true);
    expect(Object.isFrozen(decision.selectionEvidenceRefs)).toBe(true);
    expect(Object.isFrozen(decision.advisoryEvidenceRefs)).toBe(true);
    expect(Object.isFrozen(decision.excludedEvidenceRefs)).toBe(true);
    expect(Object.isFrozen(decision.requiredActions)).toBe(true);
    expect(() => (decision.selectionEvidenceRefs as string[]).push('raw-content')).toThrow(
      TypeError,
    );
  });

  it('fails closed for malformed signal and candidate material', () => {
    for (const input of [
      { signals: 'not-an-array' },
      { signals: [signal('bounded_effect_required'), signal('bounded_effect_required')] },
      {
        signals: [
          {
            ...signal('bounded_effect_required'),
            originKind: 'hidden_reasoning_availability',
          },
        ],
      },
      {
        signals: [],
        candidate: {
          mode: 'loop',
          producer: 'hidden_reasoning',
          confidence: 1,
          evidenceRefs: ['candidate:hidden-ref'],
        },
      },
    ]) {
      expect(() => policy.assess(input)).toThrow(RuntimeInitialModeAssessmentError);
    }
  });

  it('exposes the policy through a thin application use case and inbound contract', () => {
    const inbound: AssessInitialRuntimeMode = new AssessInitialRuntimeModeUseCase();

    expect(inbound.conduct({ signals: [signal('checkpointed_iteration_required')] })).toMatchObject(
      {
        status: 'candidate_selected',
        selectedInitialMode: 'loop',
      },
    );
  });
});

function signal(kind: RuntimeInitialModeSignalKind) {
  return {
    kind,
    originKind: 'explicit_user_request' as const,
    evidenceRef: `evidence:${kind}`,
  };
}

type MutableAssessment = {
  -readonly [Key in keyof ReturnType<RuntimeInitialModeAssessmentPolicy['assess']>]: ReturnType<
    RuntimeInitialModeAssessmentPolicy['assess']
  >[Key] extends readonly (infer Item)[]
    ? Item[]
    : ReturnType<RuntimeInitialModeAssessmentPolicy['assess']>[Key];
};
