import { describe, expect, it } from 'vitest';

import {
  RuntimeInitialModeAssessmentPolicy,
  RuntimeModePolicyCatalog,
  type HarnessExecutionMode,
  type RuntimeInitialModeSignalKind,
} from '../domain/execution-mode/index.js';
import {
  decideCapabilityOwnerHardSafety,
  EffectiveExecutionEnvelopePolicy,
  EffectiveExecutionEnvelopePolicyError,
  INITIAL_EXECUTION_ENVELOPE_OUTCOMES,
  type CapabilityOwnerHardSafetyDecision,
  type CapabilityOwnerHardSafetyOutcome,
  type InitialExecutionBudgetAvailability,
  type RoutingCapabilityId,
} from '../domain/execution-routing/index.js';

const policy = new EffectiveExecutionEnvelopePolicy();

const abundantBudget: InitialExecutionBudgetAvailability = {
  contextTokenBudget: 1_000_000,
  costBudget: 1_000,
  workerBudget: 100,
  retryBudget: 100,
  loopBudget: 100,
  parallelismBudget: 100,
};

describe('effective execution envelope policy', () => {
  it('exposes the exact frozen typed outcome vocabulary', () => {
    expect(INITIAL_EXECUTION_ENVELOPE_OUTCOMES).toEqual([
      'effective',
      'degraded',
      'require_context',
      'require_approval',
      'blocked',
    ]);
    expect(Object.isFrozen(INITIAL_EXECUTION_ENVELOPE_OUTCOMES)).toBe(true);
  });

  it.each([
    ['communication', 'clarification_or_explanation'],
    ['investigation', 'sourced_inspection_required'],
    ['single_task', 'bounded_effect_required'],
    ['loop', 'checkpointed_iteration_required'],
    ['orchestration', 'independent_assignments_required'],
    ['session_control', 'selected_session_control_requested'],
  ] as const)(
    'resolves selected %s into a provider-neutral effective envelope',
    (mode, signalKind) => {
      const result = policy.resolve({
        initialModeAssessment: selectedAssessment(signalKind),
        capabilityOwnerDecision: capabilityDecision(),
        budgetAvailability: abundantBudget,
      });

      expect(result).toMatchObject({
        outcome: 'effective',
        selectedMode: mode,
        budget: RuntimeModePolicyCatalog.standard().derive({ mode }).execution.budget,
        capabilityDecisions: [],
        requiredActionRefs: [],
        policyVersion: 'ai-execution-mode-catalog-v1',
        authoritySource: 'capability_owner_policy',
        authorityEffect: 'none',
        runtimeEffect: 'none',
        zeroGrant: true,
        hardSafety: 'preserved',
        finalEdgeEnforcement: 'required',
      });
      expect(result.assessmentProvenance).toMatchObject({
        candidateDisposition: 'not_provided',
        selectionEvidenceRefs: [`evidence:${signalKind}`],
        policyVersion: 'ai-execution-mode-catalog-v1',
        selectionSource: 'deterministic_observable_signals',
      });
      expect(result.capabilityDecisionProvenance).toEqual({
        sliceRef: 'slice:initial-envelope',
        boundedOutcomeRef: 'outcome:initial-envelope',
        evaluationEvidenceRefs: ['evidence:initial-envelope-evaluation'],
      });
      expect(result).not.toHaveProperty('modelTier');
      expect(result).not.toHaveProperty('reasoningEffort');
      expect(result).not.toHaveProperty('provider');
      expect(result).not.toHaveProperty('gatewayEffect');
    },
  );

  it('keeps an unresolved initial assessment as require_context without demanding later collaborators', () => {
    const assessment = new RuntimeInitialModeAssessmentPolicy().assess({ signals: [] });

    expect(policy.resolve({ initialModeAssessment: assessment })).toMatchObject({
      outcome: 'require_context',
      fallbackMode: 'communication',
      capabilityDecisions: [],
      requiredActionRefs: ['action:provide_observable_request_shape'],
      policyVersion: 'ai-execution-mode-catalog-v1',
      authoritySource: 'capability_owner_policy',
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  });

  it.each([
    ['require_context', 'require_context'],
    ['require_approval', 'require_approval'],
  ] as const)('preserves unresolved owner outcome %s', (ownerOutcome, expected) => {
    const result = policy.resolve({
      initialModeAssessment: selectedAssessment('bounded_effect_required'),
      capabilityOwnerDecision: capabilityDecision('workspace_write', 'required', ownerOutcome),
    });

    expect(result).toMatchObject({
      outcome: expected,
      selectedMode: 'single_task',
      capabilityDecisions: [],
      requiredActionRefs: [`action:${ownerOutcome}`],
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  });

  it('blocks a required denied capability and degrades an optional denied capability', () => {
    const required = policy.resolve({
      initialModeAssessment: selectedAssessment('bounded_effect_required'),
      capabilityOwnerDecision: capabilityDecision('workspace_write', 'required', 'block'),
      budgetAvailability: abundantBudget,
    });
    const optional = policy.resolve({
      initialModeAssessment: selectedAssessment('bounded_effect_required'),
      capabilityOwnerDecision: capabilityDecision('workspace_write', 'optional', 'block'),
      budgetAvailability: abundantBudget,
    });

    expect(required).toMatchObject({
      outcome: 'blocked',
      blockedCapabilityIds: ['workspace_write'],
      requiredActionRefs: ['capability:workspace_write:required_denied'],
    });
    expect(optional).toMatchObject({
      outcome: 'degraded',
      deniedOptionalCapabilityIds: ['workspace_write'],
      requiredActionRefs: ['capability:workspace_write:optional_denied'],
    });
  });

  it('keeps allow_degraded as degraded with owner-required action refs', () => {
    const result = policy.resolve({
      initialModeAssessment: selectedAssessment('sourced_inspection_required'),
      capabilityOwnerDecision: capabilityDecision('network_access', 'optional', 'allow_degraded'),
      budgetAvailability: abundantBudget,
    });

    expect(result).toMatchObject({
      outcome: 'degraded',
      degradedCapabilityIds: ['network_access'],
      deniedOptionalCapabilityIds: [],
      requiredActionRefs: [
        'action:allow_degraded',
        'action:network_access_owner_authority_required',
      ],
    });
  });

  it('narrows every budget component against both catalog ceilings and supplied availability', () => {
    const availability: InitialExecutionBudgetAvailability = {
      contextTokenBudget: 10_000,
      costBudget: 2,
      workerBudget: 20,
      retryBudget: 1,
      loopBudget: 3,
      parallelismBudget: 20,
    };
    const result = policy.resolve({
      initialModeAssessment: selectedAssessment('independent_assignments_required'),
      capabilityOwnerDecision: capabilityDecision(),
      budgetAvailability: availability,
    });

    expect(result).toMatchObject({
      outcome: 'effective',
      budget: {
        contextTokenBudget: 10_000,
        costBudget: 2,
        workerBudget: 4,
        retryBudget: 1,
        loopBudget: 3,
        parallelismBudget: 4,
      },
      budgetDecision: {
        catalogMaximum: RuntimeModePolicyCatalog.standard().derive({ mode: 'orchestration' })
          .execution.budget,
        suppliedAvailability: availability,
        effective: {
          contextTokenBudget: 10_000,
          costBudget: 2,
          workerBudget: 4,
          retryBudget: 1,
          loopBudget: 3,
          parallelismBudget: 4,
        },
        narrowedDimensions: ['contextTokenBudget', 'costBudget', 'retryBudget', 'loopBudget'],
      },
    });
    if ('budget' in result) {
      const maximum = RuntimeModePolicyCatalog.standard().derive({ mode: 'orchestration' })
        .execution.budget;
      for (const key of Object.keys(result.budget) as (keyof typeof result.budget)[]) {
        expect(result.budget[key]).toBeLessThanOrEqual(maximum[key]);
        expect(result.budget[key]).toBeLessThanOrEqual(availability[key]);
      }
    }
  });

  it.each([
    ['loop', 'checkpointed_iteration_required', 'loopBudget', 'loop_budget_unavailable'],
    [
      'orchestration',
      'independent_assignments_required',
      'workerBudget',
      'worker_budget_unavailable',
    ],
  ] as const)(
    'blocks non-viable %s budgets explicitly',
    (mode, signalKind, component, expectedFailure) => {
      const result = policy.resolve({
        initialModeAssessment: selectedAssessment(signalKind),
        capabilityOwnerDecision: capabilityDecision(),
        budgetAvailability: { ...abundantBudget, [component]: 0 },
      });

      expect(result).toMatchObject({
        outcome: 'blocked',
        selectedMode: mode,
        viabilityFailures: expect.arrayContaining([expectedFailure]),
        requiredActionRefs: expect.arrayContaining([`budget:${mode}:${expectedFailure}`]),
      });
    },
  );

  it('keeps every effective budget dimension as the independent componentwise minimum', () => {
    const availability = {
      ...abundantBudget,
      workerBudget: 0,
      parallelismBudget: 4,
    };
    const result = policy.resolve({
      initialModeAssessment: selectedAssessment('independent_assignments_required'),
      capabilityOwnerDecision: capabilityDecision(),
      budgetAvailability: availability,
    });

    expect(result).toMatchObject({
      outcome: 'blocked',
      budget: {
        workerBudget: 0,
        parallelismBudget: 4,
      },
      budgetDecision: {
        suppliedAvailability: availability,
        effective: {
          workerBudget: 0,
          parallelismBudget: 4,
        },
        narrowedDimensions: ['workerBudget'],
      },
      viabilityFailures: ['worker_budget_unavailable'],
    });
  });

  it('blocks a capability that the selected mode catalog does not support', () => {
    const result = policy.resolve({
      initialModeAssessment: selectedAssessment('clarification_or_explanation'),
      capabilityOwnerDecision: capabilityDecision('command_execute', 'required', 'allow'),
      budgetAvailability: abundantBudget,
    });

    expect(result).toMatchObject({
      outcome: 'blocked',
      selectedMode: 'communication',
      blockedCapabilityIds: ['command_execute'],
      viabilityFailures: ['capability_not_supported_by_mode'],
      requiredActionRefs: [
        'budget:communication:capability_not_supported_by_mode',
        'capability:command_execute:unsupported_by_mode:communication',
      ],
    });
  });

  it('degrades and omits an optional capability that the selected mode does not support', () => {
    const result = policy.resolve({
      initialModeAssessment: selectedAssessment('clarification_or_explanation'),
      capabilityOwnerDecision: capabilityDecision('command_execute', 'optional', 'allow'),
      budgetAvailability: abundantBudget,
    });

    expect(result).toMatchObject({
      outcome: 'degraded',
      deniedOptionalCapabilityIds: ['command_execute'],
      requiredActionRefs: ['capability:command_execute:unsupported_by_mode:communication'],
      capabilityDecisions: [{ capabilityId: 'command_execute', decision: 'denied' }],
    });
  });

  it.each([
    ['required', 'allow', ['action:owner_approval_required', 'checkpoint:before_external_edge']],
    ['optional', 'allow', ['action:owner_approval_required', 'checkpoint:before_external_edge']],
    [
      'required',
      'allow_degraded',
      [
        'action:allow_degraded',
        'action:owner_approval_required',
        'checkpoint:before_external_edge',
      ],
    ],
    [
      'optional',
      'allow_degraded',
      [
        'action:allow_degraded',
        'action:owner_approval_required',
        'checkpoint:before_external_edge',
      ],
    ],
  ] as const)(
    'preserves the catalog approval gate for a %s external action with owner %s',
    (requirement, ownerOutcome, requiredActionRefs) => {
      const result = policy.resolve({
        initialModeAssessment: selectedAssessment('clarification_or_explanation'),
        capabilityOwnerDecision: capabilityDecision('external_action', requirement, ownerOutcome),
        budgetAvailability: abundantBudget,
      });

      expect(result).toMatchObject({
        outcome: 'require_approval',
        selectedMode: 'communication',
        capabilityDecisions: [],
        requiredActionRefs,
        authorityEffect: 'none',
        runtimeEffect: 'none',
        zeroGrant: true,
        hardSafety: 'preserved',
        finalEdgeEnforcement: 'required',
      });
    },
  );

  it('returns deterministically ordered, deeply immutable projections without mutating collaborators', () => {
    const assessment = selectedAssessment('bounded_effect_required');
    const decision = capabilityDecision('workspace_write', 'optional', 'allow_degraded');
    const assessmentBefore = structuredClone(assessment);
    const decisionBefore = structuredClone(decision);

    const result = policy.resolve({
      initialModeAssessment: assessment,
      capabilityOwnerDecision: decision,
      budgetAvailability: abundantBudget,
    });

    expect(result.requiredActionRefs).toEqual([
      'action:allow_degraded',
      'action:workspace_write_authority_required',
      'checkpoint:before_workspace_write',
    ]);
    expect(isDeeplyFrozen(result)).toBe(true);
    expect(assessment).toEqual(assessmentBefore);
    expect(decision).toEqual(decisionBefore);
  });

  it('returns deliberate context outcomes when selected assessment collaborators are missing', () => {
    const initialModeAssessment = selectedAssessment('bounded_effect_required');

    expect(policy.resolve({ initialModeAssessment })).toMatchObject({
      outcome: 'require_context',
      selectedMode: 'single_task',
      capabilityDecisions: [],
      requiredActionRefs: ['action:provide_capability_owner_decision'],
    });

    expect(
      policy.resolve({
        initialModeAssessment,
        capabilityOwnerDecision: capabilityDecision(),
      }),
    ).toMatchObject({
      outcome: 'require_context',
      selectedMode: 'single_task',
      capabilityDecisions: [],
      requiredActionRefs: ['action:provide_budget_availability'],
    });
  });

  it.each(['require_context', 'require_approval'] as const)(
    'rejects a forged resolved owner snapshot containing %s',
    outcome => {
      const forged = structuredClone(
        capabilityDecision('workspace_write', 'required', outcome),
      ) as WritableCapabilityDecision;
      forged.status = 'resolved';
      delete forged.unresolvedOutcomes;
      delete forged.requiredActionRefs;
      forged.routingCapabilityDecisions = [
        {
          capabilityId: 'workspace_write',
          decision: 'denied',
          ownerRef: forged.evaluations[0]!.ownerRef,
          decisionRef: forged.evaluations[0]!.ownerDecisionRef,
          evidenceRefs: [...forged.evaluations[0]!.evidenceRefs],
        },
      ];

      expectPolicyError(forged, 'capability_decision_invalid');
    },
  );

  it('rejects owner snapshot identity, decision, and evidence causality mismatches', () => {
    const mutations: Array<(decision: WritableCapabilityDecision) => void> = [
      decision => {
        decision.evaluations[0]!.sliceRef = 'slice:causality-mismatch';
      },
      decision => {
        decision.routingCapabilityDecisions[0]!.ownerRef = 'owner:causality-mismatch';
      },
      decision => {
        decision.routingCapabilityDecisions[0]!.decisionRef = 'owner-decision:causality-mismatch';
      },
      decision => {
        decision.routingCapabilityDecisions[0]!.evidenceRefs = ['evidence:causality-mismatch'];
      },
    ];

    for (const mutate of mutations) {
      const forged = structuredClone(
        capabilityDecision('workspace_write', 'required', 'allow'),
      ) as WritableCapabilityDecision;
      mutate(forged);
      expectPolicyError(forged, 'capability_decision_invalid');
    }
  });

  it.each([
    'secret:replayable-value',
    'credential:replayable-value',
    'evidence:raw-content',
    'evidence:prompt-private',
    'evidence:systemPrompt-private',
    'owner:credentialPayload-private',
    'evidence:APIKey-private',
  ])('rejects unsafe projected ref %s without echoing it', unsafeRef => {
    const forged = structuredClone(
      capabilityDecision('workspace_write', 'required', 'allow'),
    ) as WritableCapabilityDecision;
    forged.routingCapabilityDecisions[0]!.ownerRef = unsafeRef;

    expectPolicyError(forged, 'capability_decision_invalid', unsafeRef);
  });

  it.each([
    'evidence:secret-private',
    'evidence:clientsecret-private',
    'evidence:credentialpayload-private',
    'evidence:refreshtoken-private',
  ])(
    'blocks secret-shaped assessment ref %s before it reaches assessment provenance',
    unsafeRef => {
      const forged = structuredClone(
        selectedAssessment('bounded_effect_required'),
      ) as WritableInitialAssessment;
      forged.selectionEvidenceRefs = [unsafeRef];

      let resolution: unknown;
      let error: unknown;
      try {
        resolution = policy.resolve({
          initialModeAssessment: forged as never,
          capabilityOwnerDecision: capabilityDecision(),
          budgetAvailability: abundantBudget,
        });
      } catch (caught) {
        error = caught;
      }

      expect(resolution).toBeUndefined();
      expect(error).toBeInstanceOf(EffectiveExecutionEnvelopePolicyError);
      expect(error).toMatchObject({ reason: 'assessment_invalid', wouldBlock: true });
      expect((error as Error).message).not.toContain(unsafeRef);
    },
  );

  it.each([
    'reasoning:provider-advisory',
    'reasoning:hidden-unavailable',
    'candidate:mode-proposal',
  ])('delegates forged selection-evidence role rejection without projection: %s', unsafeRef => {
    const forged = structuredClone(
      selectedAssessment('bounded_effect_required'),
    ) as WritableInitialAssessment;
    forged.selectionEvidenceRefs = [unsafeRef];

    let resolution: unknown;
    let error: unknown;
    try {
      resolution = policy.resolve({
        initialModeAssessment: forged as never,
        capabilityOwnerDecision: capabilityDecision(),
        budgetAvailability: abundantBudget,
      });
    } catch (caught) {
      error = caught;
    }

    expect(resolution).toBeUndefined();
    expect(error).toBeInstanceOf(EffectiveExecutionEnvelopePolicyError);
    expect(error).toMatchObject({ reason: 'assessment_invalid', wouldBlock: true });
    expect((error as Error).message).not.toContain(unsafeRef);
  });

  it('accepts a legitimate content reference consistently across upstream policies and envelope', () => {
    const assessment = new RuntimeInitialModeAssessmentPolicy().assess({
      signals: [
        {
          kind: 'bounded_effect_required',
          originKind: 'explicit_user_request',
          evidenceRef: 'content:request-abcdef',
        },
      ],
    });
    const decision = decideCapabilityOwnerHardSafety({
      sliceRef: 'slice:initial-envelope',
      boundedOutcomeRef: 'outcome:initial-envelope',
      requestFacts: [],
      ownerDecisionFacts: [],
      hardSafetyFacts: [],
      evaluationEvidenceRefs: ['content:request-abcdef'],
    });

    expect(
      policy.resolve({
        initialModeAssessment: assessment,
        capabilityOwnerDecision: decision,
        budgetAvailability: abundantBudget,
      }),
    ).toMatchObject({
      outcome: 'effective',
      selectedMode: 'single_task',
      assessmentProvenance: { selectionEvidenceRefs: ['content:request-abcdef'] },
      capabilityDecisionProvenance: {
        evaluationEvidenceRefs: ['content:request-abcdef'],
      },
    });
  });

  it('preserves value-safe assessment provenance and rejects selected mode/reason disagreement', () => {
    const assessment = new RuntimeInitialModeAssessmentPolicy().assess({
      signals: [
        {
          kind: 'bounded_effect_required',
          originKind: 'explicit_user_request',
          evidenceRef: 'evidence:observable-selection',
        },
        {
          kind: 'clarification_or_explanation',
          originKind: 'provider_reasoning_summary',
          evidenceRef: 'reasoning:provider-advisory',
        },
        {
          kind: 'hidden_reasoning_unavailable',
          originKind: 'hidden_reasoning_availability',
          evidenceRef: 'reasoning:hidden-unavailable',
          availabilityStatus: 'not_exposed_by_provider',
        },
      ],
      candidate: {
        mode: 'investigation',
        producer: 'model_explicit_output',
        confidence: 0.75,
        evidenceRefs: ['candidate:mode-proposal'],
      },
    });
    const result = policy.resolve({
      initialModeAssessment: assessment,
      capabilityOwnerDecision: capabilityDecision(),
      budgetAvailability: abundantBudget,
    });

    expect(result.assessmentProvenance).toEqual({
      reason: 'observable_single_task_shape',
      candidateDisposition: 'overridden_by_observable_signals',
      candidateMode: 'investigation',
      candidateProducer: 'model_explicit_output',
      candidateConfidence: 0.75,
      selectionEvidenceRefs: ['evidence:observable-selection'],
      candidateEvidenceRefs: ['candidate:mode-proposal'],
      advisoryEvidenceRefs: ['reasoning:provider-advisory'],
      excludedEvidenceRefs: ['reasoning:hidden-unavailable'],
      policyVersion: 'ai-execution-mode-catalog-v1',
      selectionSource: 'deterministic_observable_signals',
    });

    const forged = structuredClone(assessment) as WritableInitialAssessment;
    forged.reason = 'observable_loop_shape';
    expect(() =>
      policy.resolve({
        initialModeAssessment: forged as never,
        capabilityOwnerDecision: capabilityDecision(),
        budgetAvailability: abundantBudget,
      }),
    ).toThrow(expect.objectContaining({ reason: 'assessment_invalid' }));
  });

  it('uses value-safe typed errors and never reflects invalid material', () => {
    const unsafe = 'private prompt material must not appear';
    let error: unknown;
    try {
      policy.resolve({
        initialModeAssessment: selectedAssessment('bounded_effect_required'),
        capabilityOwnerDecision: capabilityDecision(),
        budgetAvailability: {
          ...abundantBudget,
          costBudget: unsafe as unknown as number,
        },
      });
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(EffectiveExecutionEnvelopePolicyError);
    expect(error).toMatchObject({
      reason: 'budget_availability_invalid',
      wouldBlock: true,
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
    expect((error as Error).message).not.toContain(unsafe);
  });
});

function selectedAssessment(kind: RuntimeInitialModeSignalKind) {
  return new RuntimeInitialModeAssessmentPolicy().assess({
    signals: [
      {
        kind,
        originKind: 'explicit_user_request',
        evidenceRef: `evidence:${kind}`,
        ...(kind === 'selected_session_control_requested'
          ? { subjectRef: 'session:selected-runtime-session' }
          : {}),
      },
    ],
  });
}

function capabilityDecision(
  capabilityId?: RoutingCapabilityId,
  requirement: 'required' | 'optional' = 'required',
  outcome: CapabilityOwnerHardSafetyOutcome = 'allow',
): CapabilityOwnerHardSafetyDecision {
  const requestRef = capabilityId ? `request:${capabilityId}` : undefined;
  const derivationRef = capabilityId ? `derivation:${capabilityId}` : undefined;
  return decideCapabilityOwnerHardSafety({
    sliceRef: 'slice:initial-envelope',
    boundedOutcomeRef: 'outcome:initial-envelope',
    requestFacts: capabilityId
      ? [
          {
            requestRef,
            derivationRef,
            request: {
              capabilityId,
              requirement,
              evidenceRefs: [`evidence:request:${capabilityId}`],
            },
          },
        ]
      : [],
    ownerDecisionFacts: capabilityId
      ? [
          {
            sliceRef: 'slice:initial-envelope',
            boundedOutcomeRef: 'outcome:initial-envelope',
            capabilityId,
            ownerRef: `owner:${capabilityId}`,
            ownerPolicyRef: `owner-policy:${capabilityId}`,
            ownerDecisionRef: `owner-decision:${capabilityId}`,
            outcome,
            authorityRequirement: 'not_required',
            ...(outcome === 'allow_degraded' ||
            outcome === 'require_context' ||
            outcome === 'require_approval'
              ? { requiredActionRefs: [`action:${outcome}`] }
              : {}),
            requiredHardSafetyFloorIds: [],
            causationRefs: [requestRef, derivationRef],
            evidenceRefs: [`evidence:owner:${capabilityId}`],
          },
        ]
      : [],
    hardSafetyFacts: [],
    evaluationEvidenceRefs: ['evidence:initial-envelope-evaluation'],
  });
}

function isDeeplyFrozen(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return true;
  if (!Object.isFrozen(value)) return false;
  return Reflect.ownKeys(value).every(key => {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    return !descriptor || !('value' in descriptor) || isDeeplyFrozen(descriptor.value);
  });
}

type WritableCapabilityDecision = {
  -readonly [Key in keyof CapabilityOwnerHardSafetyDecision]: CapabilityOwnerHardSafetyDecision[Key] extends readonly (infer Item)[]
    ? Array<{ -readonly [ItemKey in keyof Item]: Item[ItemKey] }>
    : CapabilityOwnerHardSafetyDecision[Key];
} & {
  status: 'resolved' | 'unresolved';
  unresolvedOutcomes?: Array<'require_context' | 'require_approval'>;
  requiredActionRefs?: string[];
};

type WritableInitialAssessment = {
  -readonly [Key in keyof ReturnType<typeof selectedAssessment>]: ReturnType<
    typeof selectedAssessment
  >[Key];
};

function expectPolicyError(
  capabilityOwnerDecision: unknown,
  reason: string,
  rejectedValue?: string,
): void {
  let error: unknown;
  try {
    policy.resolve({
      initialModeAssessment: selectedAssessment('bounded_effect_required'),
      capabilityOwnerDecision: capabilityOwnerDecision as CapabilityOwnerHardSafetyDecision,
      budgetAvailability: abundantBudget,
    });
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeInstanceOf(EffectiveExecutionEnvelopePolicyError);
  expect(error).toMatchObject({ reason });
  if (rejectedValue) expect((error as Error).message).not.toContain(rejectedValue);
}

const _allModesCovered: readonly HarnessExecutionMode[] = [
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
];
void _allModesCovered;
