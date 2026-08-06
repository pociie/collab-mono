import { describe, expect, it } from 'vitest';
import {
  createEffectiveRoutingEnvelope,
  createExecutionRoutingPlan,
  evidenceRequirementForTier,
  ROUTING_CANDIDATE_CONTRACT_VERSION,
  ROUTING_CAPABILITY_IDS,
  ROUTING_COMMON_WORKSTREAMS,
  ROUTING_COORDINATOR_MODES,
  ROUTING_EFFECTIVE_CONTRACT_VERSION,
  ROUTING_EVIDENCE_DURABILITIES,
  ROUTING_EVIDENCE_KINDS,
  ROUTING_EVIDENCE_REQUIREMENTS,
  ROUTING_EVIDENCE_TIER_IDS,
  ROUTING_EVIDENCE_VERIFICATIONS,
  ROUTING_EXECUTION_MODES,
  ROUTING_PATTERN_IDS,
  ROUTING_STANDARD_EFFECT_IDS,
  ROUTING_UNRESOLVED_OUTCOMES,
  ROUTING_WORK_PURPOSES,
  RoutingDomainContractError,
  type RoutingEvidenceTierId,
  type RoutingExecutionMode,
} from '../domain/execution-routing/index.js';

describe('execution routing closed provider-neutral vocabulary', () => {
  it('freezes every required closed axis without importing a runtime catalog', () => {
    expect(ROUTING_WORK_PURPOSES).toEqual([
      'explain',
      'research',
      'diagnose',
      'plan',
      'design',
      'implement',
      'refactor',
      'validate',
      'integrate',
      'monitor',
      'recover',
      'deliver',
    ]);
    expect(ROUTING_EXECUTION_MODES).toEqual([
      'communication',
      'investigation',
      'single_task',
      'loop',
      'orchestration',
      'session_control',
    ]);
    expect(ROUTING_COMMON_WORKSTREAMS).toEqual([
      'planning',
      'design',
      'implementation',
      'review',
      'validation_testing',
      'security',
      'data_migration',
      'integration',
      'delivery',
      'operations',
      'documentation',
      'frontend_implementation',
      'backend_implementation',
      'performance',
    ]);
    expect(ROUTING_PATTERN_IDS).toEqual([
      'pipeline',
      'expert_pool',
      'generator_validator',
      'fan_out_fan_in',
      'hierarchical_delegation',
      'supervisor',
    ]);
    expect(ROUTING_CAPABILITY_IDS).toEqual([
      'model_inference',
      'context_retrieval',
      'workspace_read',
      'artifact_write',
      'workspace_write',
      'command_execute',
      'network_access',
      'mcp_use',
      'agent_dispatch',
      'agent_delegate',
      'validation_execute',
      'commit_create',
      'pr_integrate',
      'external_action',
      'session_observe',
      'session_control',
    ]);
    expect(ROUTING_UNRESOLVED_OUTCOMES).toEqual([
      'allow_degraded',
      'require_context',
      'require_approval',
      'rescope',
      'block',
    ]);
    expect(ROUTING_EVIDENCE_TIER_IDS).toEqual(['E0', 'E1', 'E2', 'E3', 'E4']);
    expect(ROUTING_EVIDENCE_KINDS).toEqual([
      'source',
      'context',
      'classification',
      'policy',
      'authority',
      'execution',
      'tool_result',
      'worker_output',
      'decision',
      'validation',
      'delivery',
      'observation',
      'recovery',
    ]);
    expect(ROUTING_EVIDENCE_VERIFICATIONS).toEqual([
      'producer_record',
      'source_attribution',
      'focused_validation',
      'fan_in_and_delivery_validation',
      'independent_validation_and_accepted_gate',
    ]);
    expect(ROUTING_EVIDENCE_DURABILITIES).toEqual([
      'ephemeral',
      'session',
      'delivery',
      'governance',
    ]);
    expect(ROUTING_STANDARD_EFFECT_IDS).toEqual([
      'workspace_read',
      'artifact_write',
      'mutation',
      'command_execution',
      'external_action',
      'dispatch',
      'commit',
      'completion',
      'session_observation',
      'session_control',
    ]);

    for (const axis of [
      ROUTING_WORK_PURPOSES,
      ROUTING_EXECUTION_MODES,
      ROUTING_COMMON_WORKSTREAMS,
      ROUTING_PATTERN_IDS,
      ROUTING_CAPABILITY_IDS,
      ROUTING_UNRESOLVED_OUTCOMES,
      ROUTING_EVIDENCE_TIER_IDS,
      ROUTING_EVIDENCE_KINDS,
      ROUTING_EVIDENCE_VERIFICATIONS,
      ROUTING_EVIDENCE_DURABILITIES,
      ROUTING_STANDARD_EFFECT_IDS,
    ]) {
      expect(Object.isFrozen(axis)).toBe(true);
    }
  });

  it('uses exactly the composition contract coordinator modes', () => {
    expect(ROUTING_COORDINATOR_MODES).toEqual([
      'local_owner',
      'coordination_and_integration',
      'coordination_only',
    ]);
    expect(Object.isFrozen(ROUTING_COORDINATOR_MODES)).toBe(true);

    for (const invalid of ['none', 'coordination']) {
      const candidate = candidateFor('change', 'activated');
      candidate.coordinatorMode = invalid;
      expect(() => planFor([candidate], [envelopeFor('change')])).toThrowError(
        expect.objectContaining({ reason: 'coordinator_mode_invalid' }),
      );
    }
  });

  it('embeds the exact E0-E4 meanings, kinds, verification, and durability', () => {
    expect(ROUTING_EVIDENCE_REQUIREMENTS).toEqual({
      E0: {
        tierId: 'E0',
        meaning: 'Minimal correlation for direct communication.',
        requiredKinds: ['classification', 'execution'],
        verification: 'producer_record',
        durability: 'ephemeral',
      },
      E1: {
        tierId: 'E1',
        meaning: 'Sourced and freshness-aware evidence for investigation.',
        requiredKinds: ['source', 'context', 'classification', 'decision'],
        verification: 'source_attribution',
        durability: 'session',
      },
      E2: {
        tierId: 'E2',
        meaning: 'Reproducible evidence for one bounded task.',
        requiredKinds: ['source', 'policy', 'execution', 'tool_result', 'validation', 'decision'],
        verification: 'focused_validation',
        durability: 'session',
      },
      E3: {
        tierId: 'E3',
        meaning: 'Traceable evidence for checkpointed loops and multi-assignment orchestration.',
        requiredKinds: [
          'source',
          'policy',
          'execution',
          'worker_output',
          'decision',
          'validation',
          'delivery',
          'observation',
          'recovery',
        ],
        verification: 'fan_in_and_delivery_validation',
        durability: 'delivery',
      },
      E4: {
        tierId: 'E4',
        meaning: 'Auditable authority and acceptance evidence for protected work.',
        requiredKinds: [
          'source',
          'policy',
          'authority',
          'execution',
          'worker_output',
          'decision',
          'validation',
          'delivery',
          'observation',
          'recovery',
        ],
        verification: 'independent_validation_and_accepted_gate',
        durability: 'governance',
      },
    });
    for (const tierId of ROUTING_EVIDENCE_TIER_IDS) {
      const requirement = evidenceRequirementForTier(tierId);
      expect(Object.isFrozen(requirement)).toBe(true);
      expect(Object.isFrozen(requirement.requiredKinds)).toBe(true);
    }
  });
});

describe('execution routing plan and effective envelope invariants', () => {
  it('represents an acyclic mixed plan with one owner-resolved envelope per activated slice', () => {
    const change = candidateFor('change', 'activated');
    const delivery = candidateFor('delivery', 'unresolved');
    delivery.dependsOnSliceIds = ['change'];
    delivery.workstreams = [
      {
        kind: 'qualified',
        namespace: 'release',
        workstreamId: 'production_delivery',
        resolution: 'unresolved_registry',
        responsibilityRefs: ['responsibility:release'],
        evidenceRefs: ['evidence:qualified-workstream'],
      },
    ];
    delivery.unresolvedOutcome = 'require_context';

    const plan = planFor([delivery, change], [envelopeFor('change')]);

    expect(plan.candidateSlices.map(slice => slice.sliceId)).toEqual(['change', 'delivery']);
    expect(plan.effectiveEnvelopes).toHaveLength(1);
    expect(plan.effectiveEnvelopes[0]).toMatchObject({
      sliceRef: 'change',
      selectedMode: 'single_task',
      coordinatorMode: 'local_owner',
      authoritySource: 'owner_decisions_only',
      capabilityDecisions: [
        {
          capabilityId: 'workspace_write',
          decision: 'allowed',
          ownerRef: 'owner:workspace',
        },
      ],
      composition: { status: 'accepted' },
    });
    expect(plan.candidateSlices[1]).toMatchObject({
      state: 'unresolved',
      unresolvedOutcome: 'require_context',
    });
  });

  it('copies all inputs before deeply freezing the complete result', () => {
    const candidate = candidateFor('change', 'activated');
    const envelope = envelopeFor('change');
    const plan = planFor([candidate], [envelope]);

    candidate.purposeRequirements[0]!.evidenceRefs.push('evidence:late');
    envelope.capabilityDecisions[0]!.evidenceRefs.push('evidence:late');
    envelope.patternGraph.nodes[0]!.evidenceRefs.push('evidence:late');

    expect(plan.candidateSlices[0]!.purposeRequirements[0]!.evidenceRefs).toEqual([
      'evidence:purpose',
    ]);
    expect(plan.effectiveEnvelopes[0]!.capabilityDecisions[0]!.evidenceRefs).toEqual([
      'evidence:capability-decision',
    ]);
    expect(Object.isFrozen(plan)).toBe(true);
    expect(Object.isFrozen(plan.candidateSlices)).toBe(true);
    expect(Object.isFrozen(plan.candidateSlices[0])).toBe(true);
    expect(Object.isFrozen(plan.candidateSlices[0]!.patternGraph.nodes)).toBe(true);
    expect(Object.isFrozen(plan.effectiveEnvelopes[0]!.capabilityDecisions[0])).toBe(true);
    expect(Object.isFrozen(plan.effectiveEnvelopes[0]!.provenance.evidenceRefs)).toBe(true);
    expect(() => (plan.effectiveEnvelopes[0]!.allowedEffects as string[]).push('commit')).toThrow(
      TypeError,
    );
  });

  it('rejects duplicate ids, dangling dependencies, cycles, and duplicate envelopes', () => {
    const one = candidateFor('one', 'candidate');
    const duplicate = candidateFor('one', 'candidate');
    expect(() => planFor([one, duplicate], [])).toThrowError(
      expect.objectContaining({ reason: 'duplicate_id' }),
    );

    const dangling = candidateFor('dangling', 'candidate');
    dangling.dependsOnSliceIds = ['missing'];
    expect(() => planFor([dangling], [])).toThrowError(
      expect.objectContaining({ reason: 'dependency_missing' }),
    );

    const left = candidateFor('left', 'candidate');
    const right = candidateFor('right', 'candidate');
    left.dependsOnSliceIds = ['right'];
    right.dependsOnSliceIds = ['left'];
    expect(() => planFor([left, right], [])).toThrowError(
      expect.objectContaining({ reason: 'dependency_cycle' }),
    );

    const active = candidateFor('active', 'activated');
    expect(() =>
      planFor([active], [envelopeFor('active'), { ...envelopeFor('active'), envelopeId: 'two' }]),
    ).toThrowError(expect.objectContaining({ reason: 'effective_envelope_count_invalid' }));
  });

  it('requires exactly one envelope for activated slices and none for unresolved slices', () => {
    expect(() => planFor([candidateFor('active', 'activated')], [])).toThrowError(
      expect.objectContaining({ reason: 'effective_envelope_count_invalid' }),
    );

    const unresolved = candidateFor('blocked', 'unresolved');
    unresolved.unresolvedOutcome = 'block';
    expect(() => planFor([unresolved], [envelopeFor('blocked')])).toThrowError(
      expect.objectContaining({ reason: 'unresolved_slice_effect_claim' }),
    );
  });

  it('fails closed for unknown unqualified workstreams and unresolved qualified activation', () => {
    const unknown = candidateFor('unknown', 'candidate');
    unknown.workstreams[0]!.workstreamId = 'mystery';
    expect(() => planFor([unknown], [])).toThrowError(
      expect.objectContaining({ reason: 'workstream_invalid' }),
    );

    const qualified = candidateFor('qualified', 'activated');
    qualified.workstreams = [
      {
        kind: 'qualified',
        namespace: 'extension',
        workstreamId: 'specialist',
        resolution: 'unresolved_registry',
        responsibilityRefs: ['responsibility:specialist'],
        evidenceRefs: ['evidence:specialist'],
      },
    ];
    expect(() => planFor([qualified], [envelopeFor('qualified')])).toThrowError(
      expect.objectContaining({ reason: 'qualified_workstream_unresolved' }),
    );
  });

  it('rejects empty evidence and altered normative evidence semantics', () => {
    const noEvidence = candidateFor('empty', 'candidate');
    noEvidence.purposeRequirements[0]!.evidenceRefs = [];
    expect(() => planFor([noEvidence], [])).toThrowError(
      expect.objectContaining({ reason: 'evidence_empty' }),
    );

    const changedTier = candidateFor('tier', 'candidate');
    changedTier.evidenceRequirements = [{ ...tier('E2'), verification: 'producer_record' }];
    expect(() => planFor([changedTier], [])).toThrowError(
      expect.objectContaining({ reason: 'evidence_requirement_invalid' }),
    );
  });

  it('rejects contradictory effects and decisions outside the requested capability set', () => {
    const extraEffect = envelopeFor('change');
    extraEffect.allowedEffects = ['mutation', 'commit'];
    expect(() => createEffectiveRoutingEnvelope(extraEffect)).toThrowError(
      expect.objectContaining({ reason: 'effect_contradiction' }),
    );

    const extraCapability = envelopeFor('change');
    extraCapability.capabilityDecisions.push({
      capabilityId: 'commit_create',
      decision: 'allowed',
      ownerRef: 'owner:commit',
      decisionRef: 'decision:commit',
      evidenceRefs: ['evidence:commit'],
    });
    expect(() => createEffectiveRoutingEnvelope(extraCapability)).toThrowError(
      expect.objectContaining({ reason: 'capability_invalid' }),
    );
  });

  it.each(ROUTING_EXECUTION_MODES)(
    'never derives capability or effect authority from %s mode',
    mode => {
      const missingCapabilityOwner = envelopeFor('change', mode);
      missingCapabilityOwner.capabilityDecisions[0]!.ownerRef = undefined;
      expect(() => createEffectiveRoutingEnvelope(missingCapabilityOwner)).toThrowError(
        expect.objectContaining({ reason: 'owner_ref_missing' }),
      );

      const missingEffectOwner = envelopeFor('change', mode);
      missingEffectOwner.effectDecisions[0]!.ownerRef = undefined;
      expect(() => createEffectiveRoutingEnvelope(missingEffectOwner)).toThrowError(
        expect.objectContaining({ reason: 'owner_ref_missing' }),
      );
    },
  );

  it('rejects unaccepted composition refs and replayable authority material', () => {
    const unaccepted = envelopeFor('change');
    unaccepted.composition.status = 'candidate';
    expect(() => createEffectiveRoutingEnvelope(unaccepted)).toThrowError(
      expect.objectContaining({ reason: 'composition_unaccepted' }),
    );

    const replayable = envelopeFor('change') as ReturnType<typeof envelopeFor> & {
      accessToken?: string;
    };
    replayable.accessToken = 'opaque-token';
    expect(() => createEffectiveRoutingEnvelope(replayable)).toThrowError(
      expect.objectContaining({ reason: 'replayable_authority_material' }),
    );
  });

  it('rejects dot and dot-dot path segments in interior and terminal id/ref positions', () => {
    for (const sliceId of ['slice/./change', 'slice/.', 'slice/../change', 'slice/..']) {
      expectContractError(() => planFor([candidateFor(sliceId, 'candidate')], []), 'id_invalid');
    }

    for (const sessionRef of [
      'session/root/./change',
      'session/root/.',
      'session/root/../change',
      'session/root/..',
    ]) {
      const unsafe = envelopeFor('change');
      unsafe.sessionRef = sessionRef;
      expectContractError(() => createEffectiveRoutingEnvelope(unsafe), 'ref_invalid');
    }
  });

  it('rejects unsafe and unbounded ids and refs', () => {
    const unsafe = envelopeFor('change');
    unsafe.sessionRef = '../session';
    expectContractError(() => createEffectiveRoutingEnvelope(unsafe), 'ref_invalid');

    const unbounded = candidateFor('x'.repeat(129), 'candidate');
    expectContractError(() => planFor([unbounded], []), 'id_invalid');
  });

  it('bounds deep and wide material without leaking recursion or native errors', () => {
    let deep: Record<string, unknown> = { leaf: 'safe' };
    for (let depth = 0; depth < 20_000; depth += 1) deep = { next: deep };
    const deepInput = envelopeFor('change') as ReturnType<typeof envelopeFor> & {
      extra?: unknown;
    };
    deepInput.extra = deep;
    expectContractError(() => createEffectiveRoutingEnvelope(deepInput), 'material_invalid');

    const wide = Object.fromEntries(
      Array.from({ length: 4_100 }, (_, index) => [`entry${index}`, index]),
    );
    const wideInput = envelopeFor('change') as ReturnType<typeof envelopeFor> & {
      extra?: unknown;
    };
    wideInput.extra = wide;
    expectContractError(() => createEffectiveRoutingEnvelope(wideInput), 'material_invalid');
  });

  it('rejects cyclic, exotic-prototype, accessor, and symbol material as typed failures', () => {
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    const cyclicInput = envelopeFor('change') as ReturnType<typeof envelopeFor> & {
      extra?: unknown;
    };
    cyclicInput.extra = cycle;
    expectContractError(() => createEffectiveRoutingEnvelope(cyclicInput), 'material_invalid');

    const customPrototypeInput = envelopeFor('change');
    Object.setPrototypeOf(customPrototypeInput, { inheritedAuthority: true });
    expectContractError(
      () => createEffectiveRoutingEnvelope(customPrototypeInput),
      'material_invalid',
    );

    const nullPrototypeInput = Object.assign(Object.create(null), envelopeFor('change'));
    expectContractError(
      () => createEffectiveRoutingEnvelope(nullPrototypeInput),
      'material_invalid',
    );

    let getterCalled = false;
    const accessorInput = envelopeFor('change');
    Object.defineProperty(accessorInput, 'extraAccessor', {
      enumerable: true,
      get() {
        getterCalled = true;
        return 'must-not-be-read';
      },
    });
    expectContractError(() => createEffectiveRoutingEnvelope(accessorInput), 'material_invalid');
    expect(getterCalled).toBe(false);

    const symbolInput = envelopeFor('change') as ReturnType<typeof envelopeFor> & {
      [key: symbol]: unknown;
    };
    symbolInput[Symbol('authority')] = 'not-a-string-key';
    expectContractError(() => createEffectiveRoutingEnvelope(symbolInput), 'material_invalid');
  });

  it('normalizes proxy and reflective trap failures to the domain error', () => {
    const reflectiveFailures = [
      new Proxy(envelopeFor('change'), {
        getPrototypeOf() {
          throw new RangeError('prototype trap');
        },
      }),
      new Proxy(envelopeFor('change'), {
        ownKeys() {
          throw new Error('ownKeys trap');
        },
      }),
      new Proxy(envelopeFor('change'), {
        getOwnPropertyDescriptor() {
          throw new Error('descriptor trap');
        },
      }),
    ];

    for (const input of reflectiveFailures) {
      expectContractError(() => createEffectiveRoutingEnvelope(input), 'material_invalid');
    }
  });

  it.each(ROUTING_EXECUTION_MODES)(
    'does not amplify authority from any independent hint axis in %s mode',
    mode => {
      for (const axis of [
        'purpose',
        'pattern',
        'model_hint',
        'provider_hint',
        'workstream',
        'agent_binding_refs',
      ] as const) {
        const candidate = candidateFor(`candidate-${axis}-${mode}`, 'activated');
        const envelope = envelopeFor(candidate.sliceId, mode);
        candidate.modeSelection.selected = mode;
        candidate.modeSelection.alternatives = [
          mode === 'communication' ? 'single_task' : 'communication',
        ];
        applyAuthorityHint(axis, candidate, envelope);
        envelope.capabilityDecisions[0]!.ownerRef = undefined;

        expectContractError(() => planFor([candidate], [envelope]), 'owner_ref_missing');
      }
    },
  );
});

type AuthorityHintAxis =
  | 'purpose'
  | 'pattern'
  | 'model_hint'
  | 'provider_hint'
  | 'workstream'
  | 'agent_binding_refs';

function applyAuthorityHint(
  axis: AuthorityHintAxis,
  candidate: ReturnType<typeof candidateFor>,
  envelope: ReturnType<typeof envelopeFor>,
): void {
  switch (axis) {
    case 'purpose':
      candidate.purposeRequirements[0]!.purpose = 'deliver';
      envelope.purposeRequirements[0]!.purpose = 'deliver';
      return;
    case 'pattern':
      candidate.patternGraph.nodes[0]!.patternId = 'supervisor';
      envelope.patternGraph.nodes[0]!.patternId = 'supervisor';
      return;
    case 'model_hint': {
      const hint = {
        hintKind: 'model',
        hintRef: 'model:claims-authority',
        requirement: 'preferred',
        evidenceRefs: ['evidence:model-hint'],
      };
      candidate.modelProviderHints = [{ ...hint }];
      envelope.modelProviderHints = [{ ...hint }];
      return;
    }
    case 'provider_hint': {
      const hint = {
        hintKind: 'provider',
        hintRef: 'provider:claims-authority',
        requirement: 'preferred',
        evidenceRefs: ['evidence:provider-hint'],
      };
      candidate.modelProviderHints = [{ ...hint }];
      envelope.modelProviderHints = [{ ...hint }];
      return;
    }
    case 'workstream':
      candidate.workstreams[0]!.workstreamId = 'delivery';
      envelope.workstreams[0]!.workstreamId = 'delivery';
      return;
    case 'agent_binding_refs':
      candidate.provenance.producerRef = 'agent:claims-authority';
      envelope.provenance.producerRef = 'agent:claims-authority';
      envelope.bindingRefs = ['binding:claims-authority'];
      envelope.assignmentRefs = ['agent:claims-authority'];
      envelope.ownershipClaimRefs = ['claim:claims-authority'];
      return;
  }
}

function expectContractError(
  operation: () => unknown,
  reason: InstanceType<typeof RoutingDomainContractError>['reason'],
): void {
  let thrown: unknown;
  try {
    operation();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(RoutingDomainContractError);
  expect(thrown).toMatchObject({ reason, wouldBlock: true });
}

function planFor(
  candidateSlices: ReturnType<typeof candidateFor>[],
  effectiveEnvelopes: ReturnType<typeof envelopeFor>[],
) {
  return createExecutionRoutingPlan({
    planId: 'plan:phase1a',
    candidateSlices,
    effectiveEnvelopes,
    provenance: provenance('plan'),
  });
}

function candidateFor(sliceId: string, state: 'candidate' | 'activated' | 'unresolved') {
  return {
    sliceId,
    state,
    dependsOnSliceIds: [] as string[],
    purposeRequirements: [
      {
        purpose: 'implement',
        evidenceRefs: ['evidence:purpose'] as string[],
      },
    ],
    modeSelection: {
      selected: 'single_task',
      alternatives: ['loop'],
      selectionEvidenceRefs: ['evidence:mode'],
    },
    workstreams: [
      {
        kind: 'common',
        workstreamId: 'implementation',
        responsibilityRefs: ['responsibility:implementation'],
        evidenceRefs: ['evidence:workstream'],
      },
    ] as Array<Record<string, unknown>>,
    patternGraph: patternGraph(),
    coordinatorMode: 'local_owner',
    executionSurfaceCandidates: [
      {
        surfaceId: 'local_workspace',
        requirement: 'required',
        evidenceRefs: ['evidence:surface'],
      },
    ],
    capabilityRequests: [
      {
        capabilityId: 'workspace_write',
        requirement: 'required',
        evidenceRefs: ['evidence:capability-request'],
      },
    ],
    modelProviderHints: [
      {
        hintKind: 'provider',
        hintRef: 'provider:preferred',
        requirement: 'optional',
        evidenceRefs: ['evidence:provider-hint'],
      },
    ],
    evidenceRequirements: [tier('E2')] as Array<Record<string, unknown>>,
    humanGateRequirements: [
      {
        gateRef: 'gate:change',
        requirement: 'required',
        evidenceRefs: ['evidence:gate-requirement'],
      },
    ],
    budget: budget(),
    degradation: {
      strategy: 'none',
      evidenceRefs: ['evidence:degradation'],
    },
    requestedEffects: ['mutation'],
    requestedOutcomeRefs: ['outcome:source-change'],
    alternatives: [
      {
        alternativeId: 'plan_only',
        requestedOutcomeRefs: ['outcome:plan'],
        evidenceRefs: ['evidence:alternative'],
      },
    ],
    ...(state === 'unresolved' ? { unresolvedOutcome: 'block' } : {}),
    candidateContractVersion: ROUTING_CANDIDATE_CONTRACT_VERSION,
    provenance: provenance(`candidate:${sliceId}`),
  };
}

function envelopeFor(sliceRef: string, selectedMode: RoutingExecutionMode = 'single_task') {
  return {
    envelopeId: `envelope:${sliceRef}`,
    sliceRef,
    purposeRequirements: [
      {
        purpose: 'implement',
        evidenceRefs: ['evidence:purpose-effective'],
      },
    ],
    selectedMode,
    modeSelectionEvidenceRefs: ['evidence:mode-effective'],
    workstreams: [
      {
        kind: 'common',
        workstreamId: 'implementation',
        responsibilityRefs: ['responsibility:implementation'],
        evidenceRefs: ['evidence:workstream-effective'],
      },
    ],
    patternGraph: patternGraph(),
    coordinatorMode: 'local_owner',
    executionSurface: {
      surfaceId: 'local_workspace',
      ownerRef: 'owner:surface',
      decisionRef: 'decision:surface',
      evidenceRefs: ['evidence:surface-decision'],
    },
    capabilityRequests: [
      {
        capabilityId: 'workspace_write',
        requirement: 'required',
        evidenceRefs: ['evidence:capability-request'],
      },
    ],
    capabilityDecisions: [
      {
        capabilityId: 'workspace_write',
        decision: 'allowed',
        ownerRef: 'owner:workspace' as string | undefined,
        decisionRef: 'decision:workspace',
        evidenceRefs: ['evidence:capability-decision'] as string[],
      },
    ],
    modelProviderHints: [
      {
        hintKind: 'provider',
        hintRef: 'provider:preferred',
        requirement: 'optional',
        evidenceRefs: ['evidence:provider-hint'],
      },
    ],
    evidenceRequirements: [tier('E2')],
    humanGates: [
      {
        gateRef: 'gate:change',
        status: 'accepted',
        ownerRef: 'owner:gate',
        decisionRef: 'decision:gate',
        evidenceRefs: ['evidence:gate-decision'],
      },
    ],
    budget: budget(),
    degradation: {
      strategy: 'none',
      evidenceRefs: ['evidence:degradation'],
    },
    requestedEffects: ['mutation'],
    allowedEffects: ['mutation'] as string[],
    effectDecisions: [
      {
        effectId: 'mutation',
        decision: 'allowed',
        ownerRef: 'owner:mutation' as string | undefined,
        decisionRef: 'decision:mutation',
        evidenceRefs: ['evidence:effect-decision'],
      },
    ],
    composition: {
      compositionRef: 'composition:phase1a',
      acceptanceRef: 'acceptance:composition',
      status: 'accepted',
    },
    bindingRefs: ['binding:runtime-domain-lead'],
    assignmentRefs: ['assignment:runtime-domain-lead'],
    ownershipClaimRefs: ['claim:domain', 'claim:test'],
    sessionRef: 'session:phase1a',
    runRef: 'run:phase1a',
    contractVersions: {
      candidate: ROUTING_CANDIDATE_CONTRACT_VERSION,
      effective: ROUTING_EFFECTIVE_CONTRACT_VERSION,
    },
    provenance: provenance(`envelope:${sliceRef}`),
  };
}

function patternGraph() {
  return {
    nodes: [
      {
        nodeId: 'pattern:primary',
        patternId: 'pipeline',
        evidenceRefs: ['evidence:pattern'] as string[],
      },
    ],
    edges: [] as Array<{ fromNodeId: string; toNodeId: string }>,
  };
}

function budget() {
  return {
    contextTokenBudget: 12_000,
    costBudget: 4,
    workerBudget: 0,
    retryBudget: 1,
    loopBudget: 0,
    parallelismBudget: 1,
  };
}

function provenance(subject: string) {
  return {
    sourceRevision: '6b513682709536fa01d7dd6d4aaa9e9412a9d543',
    producerRef: 'binding:runtime-domain-lead',
    correlationRef: `correlation:${subject}`,
    causationRefs: [] as string[],
    evidenceRefs: [`evidence:${subject}`],
  };
}

function tier(tierId: RoutingEvidenceTierId) {
  const requirement = evidenceRequirementForTier(tierId);
  return {
    ...requirement,
    requiredKinds: [...requirement.requiredKinds],
  };
}
