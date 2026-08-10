import { describe, expect, it } from 'vitest';
import {
  CAPABILITY_OWNER_HARD_SAFETY_OUTCOMES,
  decideCapabilityOwnerHardSafety,
  ROUTING_CAPABILITY_IDS,
  ROUTING_HARD_SAFETY_ASSESSMENTS,
  ROUTING_HARD_SAFETY_FLOOR_IDS,
  validateCapabilityOwnerHardSafetyDecisionSnapshot,
  type CapabilityOwnerDecisionFact,
  type CapabilityOwnerHardSafetyDecisionErrorReason,
  type CapabilityOwnerHardSafetyDecisionInput,
  type CapabilityOwnerHardSafetyOutcome,
  type CapabilityOwnerHardSafetyRequestFact,
  type RoutingCapabilityId,
  type RoutingHardSafetyFact,
  type RoutingHardSafetyFloorId,
} from '../domain/execution-routing/index.js';

describe('capability-owner and hard-safety decision policy', () => {
  it('exposes the exact frozen five-state, nine-floor, and four-assessment vocabularies', () => {
    expect(CAPABILITY_OWNER_HARD_SAFETY_OUTCOMES).toEqual([
      'allow',
      'allow_degraded',
      'require_context',
      'require_approval',
      'block',
    ]);
    expect(ROUTING_HARD_SAFETY_FLOOR_IDS).toEqual([
      'explicit_user_denial',
      'secret_containment',
      'sandbox_boundary',
      'positive_workspace_authority',
      'destructive_external_action',
      'public_contract_change',
      'production_release',
      'cancellation_and_expiry',
      'authority_non_replay',
    ]);
    expect(ROUTING_HARD_SAFETY_ASSESSMENTS).toEqual([
      'satisfied',
      'not_applicable',
      'violated',
      'unresolved',
    ]);
    expect(Object.isFrozen(CAPABILITY_OWNER_HARD_SAFETY_OUTCOMES)).toBe(true);
    expect(Object.isFrozen(ROUTING_HARD_SAFETY_FLOOR_IDS)).toBe(true);
    expect(Object.isFrozen(ROUTING_HARD_SAFETY_ASSESSMENTS)).toBe(true);
  });

  it('evaluates all 16 capabilities and all nine floors with exact subset matching', () => {
    expect(ROUTING_CAPABILITY_IDS).toHaveLength(16);
    expect(ROUTING_HARD_SAFETY_FLOOR_IDS).toHaveLength(9);
    const requestFacts = ROUTING_CAPABILITY_IDS.map(requestFact);
    const ownerDecisionFacts = ROUTING_CAPABILITY_IDS.map((capabilityId, index) =>
      ownerFact(capabilityId, 'allow', {
        authorityRequirement: index === 0 ? 'required' : 'not_required',
        positiveAuthorityRef: index === 0 ? `authority:${capabilityId}` : undefined,
        requiredHardSafetyFloorIds:
          index < ROUTING_HARD_SAFETY_FLOOR_IDS.length
            ? [ROUTING_HARD_SAFETY_FLOOR_IDS[index]!]
            : [],
      }),
    );
    const hardSafetyFacts = ROUTING_HARD_SAFETY_FLOOR_IDS.map((floorId, index) =>
      safetyFact(ROUTING_CAPABILITY_IDS[index]!, floorId, 'satisfied'),
    );

    const result = decideCapabilityOwnerHardSafety(
      input({ requestFacts, ownerDecisionFacts, hardSafetyFacts }),
    );

    expect(result.status).toBe('resolved');
    expect(result.evaluations.map(evaluation => evaluation.capabilityId)).toEqual(
      ROUTING_CAPABILITY_IDS,
    );
    expect(result.routingCapabilityDecisions).toHaveLength(16);
    expect(result.evaluations.flatMap(evaluation => evaluation.appliedHardSafetyFloorIds)).toEqual(
      ROUTING_HARD_SAFETY_FLOOR_IDS,
    );
    expect(result.authoritySource).toBe('capability_owner_policy');
    expect(result.authorityEffect).toBe('none');
    expect(result.runtimeEffect).toBe('none');
  });

  it.each([
    ['allow', 'allowed'],
    ['allow_degraded', 'degraded'],
    ['block', 'denied'],
  ] as const)('projects resolved owner outcome %s to %s', (outcome, decision) => {
    const requiredActionRefs = outcome === 'allow_degraded' ? ['action:degraded'] : undefined;
    const result = decideCapabilityOwnerHardSafety(
      input({
        ownerDecisionFacts: [
          ownerFact('workspace_write', outcome, {
            requiredActionRefs,
          }),
        ],
      }),
    );

    expect(result.status).toBe('resolved');
    expect(result.evaluations[0]).toMatchObject({
      outcome,
      authoritySource: 'capability_owner_policy',
      authorityEffect: 'none',
      runtimeEffect: 'none',
    });
    expect(result.routingCapabilityDecisions).toEqual([
      {
        capabilityId: 'workspace_write',
        decision,
        ownerRef: 'owner:workspace_write',
        decisionRef: 'owner-decision:workspace_write',
        evidenceRefs: [
          'evidence:evaluation',
          'evidence:owner:workspace_write',
          'evidence:request:workspace_write',
        ],
      },
    ]);
  });

  it('keeps context and approval unresolved with no three-state projection', () => {
    const requestFacts = [requestFact('workspace_write'), requestFact('network_access')];
    const ownerDecisionFacts = [
      ownerFact('workspace_write', 'require_context', {
        requiredActionRefs: ['action:context'],
      }),
      ownerFact('network_access', 'require_approval', {
        requiredActionRefs: ['action:approval'],
      }),
    ];

    const result = decideCapabilityOwnerHardSafety(input({ requestFacts, ownerDecisionFacts }));

    expect(result).toMatchObject({
      status: 'unresolved',
      routingCapabilityDecisions: [],
      unresolvedOutcomes: ['require_context', 'require_approval'],
      requiredActionRefs: ['action:approval', 'action:context'],
      authoritySource: 'capability_owner_policy',
      authorityEffect: 'none',
      runtimeEffect: 'none',
    });
    expect(result.evaluations.map(evaluation => evaluation.outcome)).toEqual([
      'require_context',
      'require_approval',
    ]);
  });

  it('applies block, approval, context, degraded, allow precedence without safety widening', () => {
    const cases: readonly {
      ownerOutcome: CapabilityOwnerHardSafetyOutcome;
      ownerActions?: string[];
      assessment: RoutingHardSafetyFact['assessment'];
      unresolvedOutcome?: 'require_context' | 'require_approval';
      expected: CapabilityOwnerHardSafetyOutcome;
    }[] = [
      { ownerOutcome: 'allow', assessment: 'violated', expected: 'block' },
      {
        ownerOutcome: 'allow',
        assessment: 'unresolved',
        unresolvedOutcome: 'require_approval',
        expected: 'require_approval',
      },
      {
        ownerOutcome: 'allow_degraded',
        ownerActions: ['action:degraded'],
        assessment: 'unresolved',
        unresolvedOutcome: 'require_context',
        expected: 'require_context',
      },
      {
        ownerOutcome: 'require_approval',
        ownerActions: ['action:approval'],
        assessment: 'unresolved',
        unresolvedOutcome: 'require_context',
        expected: 'require_approval',
      },
      {
        ownerOutcome: 'block',
        assessment: 'satisfied',
        expected: 'block',
      },
    ];

    for (const testCase of cases) {
      const owner = ownerFact('external_action', testCase.ownerOutcome, {
        requiredHardSafetyFloorIds: ['explicit_user_denial'],
        requiredActionRefs: testCase.ownerActions,
      });
      const safety =
        testCase.assessment === 'unresolved'
          ? safetyFact(
              'external_action',
              'explicit_user_denial',
              'unresolved',
              testCase.unresolvedOutcome,
            )
          : safetyFact('external_action', 'explicit_user_denial', testCase.assessment);
      const result = decideCapabilityOwnerHardSafety(
        input({
          requestFacts: [requestFact('external_action')],
          ownerDecisionFacts: [owner],
          hardSafetyFacts: [safety],
        }),
      );
      expect(result.evaluations[0]!.outcome).toBe(testCase.expected);
    }
  });

  it('requires positive authority only for required allow paths and never infers it', () => {
    const validRequired = input({
      ownerDecisionFacts: [
        ownerFact('workspace_write', 'allow', {
          authorityRequirement: 'required',
          positiveAuthorityRef: 'authority:workspace-write',
        }),
      ],
    });
    expect(decideCapabilityOwnerHardSafety(validRequired).evaluations[0]).toMatchObject({
      authorityRequirement: 'required',
      positiveAuthorityRef: 'authority:workspace-write',
    });

    for (const invalidOwner of [
      ownerFact('workspace_write', 'allow', { authorityRequirement: 'required' }),
      ownerFact('workspace_write', 'allow', {
        authorityRequirement: 'not_required',
        positiveAuthorityRef: 'authority:forbidden',
      }),
      ownerFact('workspace_write', 'block', {
        authorityRequirement: 'required',
        positiveAuthorityRef: 'authority:forbidden',
      }),
      ownerFact('workspace_write', 'require_context', {
        authorityRequirement: 'required',
        positiveAuthorityRef: 'authority:forbidden',
        requiredActionRefs: ['action:context'],
      }),
    ]) {
      expectDecisionError(
        () => decideCapabilityOwnerHardSafety(input({ ownerDecisionFacts: [invalidOwner] })),
        'authority_invalid',
      );
    }
  });

  it('requires action refs exactly for degraded or unresolved owner and safety facts', () => {
    for (const invalidOwner of [
      ownerFact('workspace_write', 'allow_degraded'),
      ownerFact('workspace_write', 'require_context'),
      ownerFact('workspace_write', 'require_approval'),
      ownerFact('workspace_write', 'allow', { requiredActionRefs: ['action:forbidden'] }),
      ownerFact('workspace_write', 'block', { requiredActionRefs: ['action:forbidden'] }),
    ]) {
      expectDecisionError(
        () => decideCapabilityOwnerHardSafety(input({ ownerDecisionFacts: [invalidOwner] })),
        'material_invalid',
      );
    }

    const unresolvedWithoutAction = {
      ...safetyFact('workspace_write', 'sandbox_boundary', 'unresolved', 'require_context'),
    } as unknown as Record<string, unknown>;
    delete unresolvedWithoutAction.requiredActionRefs;
    expectDecisionError(
      () =>
        decideCapabilityOwnerHardSafety(
          input({
            ownerDecisionFacts: [
              ownerFact('workspace_write', 'allow', {
                requiredHardSafetyFloorIds: ['sandbox_boundary'],
              }),
            ],
            hardSafetyFacts: [unresolvedWithoutAction as unknown as RoutingHardSafetyFact],
          }),
        ),
      'material_invalid',
    );
  });

  it('enforces exact request-owner bijection, compound identity, and explicit causality', () => {
    const missingOwner = input({ ownerDecisionFacts: [] });
    expectDecisionError(() => decideCapabilityOwnerHardSafety(missingOwner), 'identity_mismatch');

    const orphanOwner = input({
      ownerDecisionFacts: [ownerFact('workspace_write'), ownerFact('network_access')],
    });
    expectDecisionError(() => decideCapabilityOwnerHardSafety(orphanOwner), 'identity_mismatch');

    const wrongIdentity = input();
    wrongIdentity.ownerDecisionFacts[0]!.sliceRef = 'slice:other';
    expectDecisionError(() => decideCapabilityOwnerHardSafety(wrongIdentity), 'identity_mismatch');

    const missingRequestCause = input();
    missingRequestCause.ownerDecisionFacts[0]!.causationRefs = ['derivation:workspace_write'];
    expectDecisionError(
      () => decideCapabilityOwnerHardSafety(missingRequestCause),
      'causation_missing',
    );
  });

  it('requires the exact sorted owner floor subset with no missing, extra, or orphan fact', () => {
    const owner = ownerFact('workspace_write', 'allow', {
      requiredHardSafetyFloorIds: ['secret_containment', 'sandbox_boundary'],
    });
    const valid = input({
      ownerDecisionFacts: [owner],
      hardSafetyFacts: [
        safetyFact('workspace_write', 'sandbox_boundary', 'not_applicable'),
        safetyFact('workspace_write', 'secret_containment', 'satisfied'),
      ],
    });
    expect(
      decideCapabilityOwnerHardSafety(valid).evaluations[0]!.appliedHardSafetyFloorIds,
    ).toEqual(['secret_containment', 'sandbox_boundary']);

    const missing = input({ ownerDecisionFacts: [owner], hardSafetyFacts: [] });
    expectDecisionError(() => decideCapabilityOwnerHardSafety(missing), 'safety_subset_invalid');

    const extra = input({
      hardSafetyFacts: [safetyFact('workspace_write', 'sandbox_boundary', 'satisfied')],
    });
    expectDecisionError(() => decideCapabilityOwnerHardSafety(extra), 'safety_subset_invalid');

    const unsorted = input({
      ownerDecisionFacts: [
        ownerFact('workspace_write', 'allow', {
          requiredHardSafetyFloorIds: ['sandbox_boundary', 'secret_containment'],
        }),
      ],
    });
    expectDecisionError(() => decideCapabilityOwnerHardSafety(unsorted), 'safety_subset_invalid');
  });

  it('requires safety facts to cite request, derivation, and owner-decision causes', () => {
    const owner = ownerFact('workspace_write', 'allow', {
      requiredHardSafetyFloorIds: ['sandbox_boundary'],
    });
    const safety = safetyFact('workspace_write', 'sandbox_boundary', 'satisfied');
    safety.causationRefs = ['request:workspace_write', 'derivation:workspace_write'];
    expectDecisionError(
      () =>
        decideCapabilityOwnerHardSafety(
          input({ ownerDecisionFacts: [owner], hardSafetyFacts: [safety] }),
        ),
      'causation_missing',
    );
  });

  it('retains separate request, owner, per-safety, and aggregate evidence attribution', () => {
    const result = decideCapabilityOwnerHardSafety(
      input({
        ownerDecisionFacts: [
          ownerFact('workspace_write', 'allow', {
            requiredHardSafetyFloorIds: ['sandbox_boundary'],
          }),
        ],
        hardSafetyFacts: [
          safetyFact('workspace_write', 'sandbox_boundary', 'satisfied', undefined, [
            'evidence:safety',
          ]),
        ],
        evaluationEvidenceRefs: ['evidence:evaluation', 'evidence:shared'],
      }),
    );
    const evaluation = result.evaluations[0]!;

    expect(evaluation.requestEvidenceRefs).toEqual(['evidence:request:workspace_write']);
    expect(evaluation.ownerEvidenceRefs).toEqual(['evidence:owner:workspace_write']);
    expect(evaluation.hardSafetyEvidence).toEqual([
      {
        safetyFactRef: 'safety:workspace_write:sandbox_boundary',
        floorId: 'sandbox_boundary',
        assessment: 'satisfied',
        evidenceRefs: ['evidence:safety'],
      },
    ]);
    expect(evaluation.evidenceRefs).toEqual([
      'evidence:evaluation',
      'evidence:owner:workspace_write',
      'evidence:request:workspace_write',
      'evidence:safety',
      'evidence:shared',
    ]);
  });

  it('rejects all private-reasoning and raw-content keys without echoing rejected values', () => {
    for (const key of [
      'reason',
      'reasons',
      'rationale',
      'analysis',
      'thinking',
      'chainOfThought',
      'prompt',
      'promptExcerpt',
      'modelOutput',
      'rawEvidence',
      'content',
    ]) {
      const material = input() as unknown as Record<string, unknown>;
      (material.requestFacts as Record<string, unknown>[])[0]![key] = 'must-not-echo';
      try {
        decideCapabilityOwnerHardSafety(material);
        throw new Error('expected decision to fail');
      } catch (error) {
        expect(error).toMatchObject({
          name: 'CapabilityOwnerHardSafetyDecisionError',
          reason: 'material_invalid',
          authorityEffect: 'none',
          runtimeEffect: 'none',
        });
        expect(String(error)).not.toContain('must-not-echo');
      }
    }
  });

  it('rejects replayable authority material, accessors, symbols, prototypes, and cycles', () => {
    for (const key of ['authorization', 'accessToken', 'api_key', 'credentials']) {
      const material = input() as unknown as Record<string, unknown>;
      (material.ownerDecisionFacts as Record<string, unknown>[])[0]![key] = 'not-a-ref';
      expectDecisionError(
        () => decideCapabilityOwnerHardSafety(material),
        'replayable_authority_material',
      );
    }

    const accessor = input();
    let getterCalls = 0;
    Object.defineProperty(accessor.ownerDecisionFacts[0], 'outcome', {
      enumerable: true,
      get() {
        getterCalls += 1;
        return 'allow';
      },
    });
    expectDecisionError(() => decideCapabilityOwnerHardSafety(accessor), 'material_invalid');
    expect(getterCalls).toBe(0);

    const symbol = input() as unknown as Record<PropertyKey, unknown>;
    symbol[Symbol('hidden')] = true;
    expectDecisionError(() => decideCapabilityOwnerHardSafety(symbol), 'material_invalid');

    expectDecisionError(
      () => decideCapabilityOwnerHardSafety(Object.assign(Object.create(null), input())),
      'material_invalid',
    );

    const cyclic = input() as unknown as Record<string, unknown>;
    cyclic.extra = cyclic;
    expectDecisionError(() => decideCapabilityOwnerHardSafety(cyclic), 'material_invalid');
  });

  it('rejects unsafe refs, duplicates, sparse arrays, extra fields, and malformed enums', () => {
    const unsafe = input();
    unsafe.requestFacts[0]!.requestRef = '../unsafe path';
    expectDecisionError(() => decideCapabilityOwnerHardSafety(unsafe), 'ref_invalid');

    const duplicateEvidence = input();
    duplicateEvidence.evaluationEvidenceRefs = ['evidence:same', 'evidence:same'];
    expectDecisionError(() => decideCapabilityOwnerHardSafety(duplicateEvidence), 'duplicate_ref');

    const sparse = input();
    sparse.hardSafetyFacts = new Array(1) as MutableSafetyFact[];
    expectDecisionError(() => decideCapabilityOwnerHardSafety(sparse), 'material_invalid');

    const extra = input() as unknown as Record<string, unknown>;
    extra.mode = 'orchestration';
    expectDecisionError(() => decideCapabilityOwnerHardSafety(extra), 'material_invalid');

    const invalidOutcome = input();
    invalidOutcome.ownerDecisionFacts[0]!.outcome = 'approve' as never;
    expectDecisionError(
      () => decideCapabilityOwnerHardSafety(invalidOutcome),
      'owner_outcome_invalid',
    );
  });

  it('accepts exact bounds and rejects over-bounds material atomically', () => {
    const maximumRef = input();
    maximumRef.sliceRef = `slice:${'a'.repeat(250)}`;
    maximumRef.ownerDecisionFacts[0]!.sliceRef = maximumRef.sliceRef;
    expect(decideCapabilityOwnerHardSafety(maximumRef).sliceRef).toHaveLength(256);

    const overlongRef = input();
    overlongRef.sliceRef = `slice:${'a'.repeat(251)}`;
    expectDecisionError(() => decideCapabilityOwnerHardSafety(overlongRef), 'ref_invalid');

    const tooManyEvidenceRefs = input();
    tooManyEvidenceRefs.evaluationEvidenceRefs = Array.from(
      { length: 65 },
      (_, index) => `evidence:${index}`,
    );
    expectDecisionError(
      () => decideCapabilityOwnerHardSafety(tooManyEvidenceRefs),
      'material_invalid',
    );

    const deep = input() as unknown as Record<string, unknown>;
    let cursor: Record<string, unknown> = {};
    deep.extra = cursor;
    for (let index = 0; index < 33; index += 1) {
      const next: Record<string, unknown> = {};
      cursor.next = next;
      cursor = next;
    }
    expectDecisionError(() => decideCapabilityOwnerHardSafety(deep), 'material_invalid');
  });

  it('is deterministic, input-order independent, non-mutating, and deeply frozen', () => {
    const material = input({
      requestFacts: [requestFact('network_access'), requestFact('workspace_write')],
      ownerDecisionFacts: [
        ownerFact('network_access', 'allow', {
          requiredHardSafetyFloorIds: ['secret_containment'],
        }),
        ownerFact('workspace_write', 'allow_degraded', {
          requiredActionRefs: ['action:degraded'],
          requiredHardSafetyFloorIds: ['sandbox_boundary'],
        }),
      ],
      hardSafetyFacts: [
        safetyFact('workspace_write', 'sandbox_boundary', 'satisfied'),
        safetyFact('network_access', 'secret_containment', 'not_applicable'),
      ],
      evaluationEvidenceRefs: ['evidence:z', 'evidence:a'],
    });
    const before = structuredClone(material);

    const first = decideCapabilityOwnerHardSafety(material);
    const second = decideCapabilityOwnerHardSafety(structuredClone(material));
    const reordered = decideCapabilityOwnerHardSafety({
      ...structuredClone(material),
      requestFacts: [...structuredClone(material.requestFacts)].reverse(),
      ownerDecisionFacts: [...structuredClone(material.ownerDecisionFacts)].reverse(),
      hardSafetyFacts: [...structuredClone(material.hardSafetyFacts)].reverse(),
    });

    expect(material).toEqual(before);
    expect(first).toEqual(second);
    expect(first).toEqual(reordered);
    expect(first.evaluations.map(evaluation => evaluation.capabilityId)).toEqual([
      'workspace_write',
      'network_access',
    ]);
    expectDeeplyFrozen(first);

    material.requestFacts[0]!.request.evidenceRefs[0] = 'evidence:mutated-input';
    expect(first.evaluations[1]!.requestEvidenceRefs).toEqual(['evidence:request:network_access']);
  });

  it('owns the exact registered-capability secret-containment reference exception', () => {
    const result = decideCapabilityOwnerHardSafety(
      input({
        requestFacts: [requestFact('network_access')],
        ownerDecisionFacts: [
          ownerFact('network_access', 'allow', {
            requiredHardSafetyFloorIds: ['secret_containment'],
          }),
        ],
        hardSafetyFacts: [safetyFact('network_access', 'secret_containment', 'satisfied')],
      }),
    );

    expect(result.evaluations[0]!.hardSafetyEvidence[0]).toMatchObject({
      safetyFactRef: 'safety:network_access:secret_containment',
      evidenceRefs: ['evidence:safety:network_access:secret_containment'],
    });
    expect(validateCapabilityOwnerHardSafetyDecisionSnapshot(structuredClone(result))).toEqual(
      result,
    );
  });

  it.each([
    'safety:filesystem:secret_containment',
    'evidence:safety:filesystem:secret_containment',
    'safety:secret_containment',
    'validation:safety:network_access:secret_containment',
    'safety:network_access:secret_containment:extra',
    'evidence:secret-private',
  ])(
    'rejects unregistered or inexact secret refs in generated and snapshot material: %s',
    reference => {
      const material = input({
        requestFacts: [requestFact('network_access')],
        ownerDecisionFacts: [
          ownerFact('network_access', 'allow', {
            requiredHardSafetyFloorIds: ['secret_containment'],
          }),
        ],
        hardSafetyFacts: [safetyFact('network_access', 'secret_containment', 'satisfied')],
      });
      material.hardSafetyFacts[0]!.safetyFactRef = reference;
      expectDecisionErrorWithoutEcho(
        () => decideCapabilityOwnerHardSafety(material),
        'ref_invalid',
        reference,
      );

      const valid = decideCapabilityOwnerHardSafety(
        input({
          requestFacts: [requestFact('network_access')],
          ownerDecisionFacts: [
            ownerFact('network_access', 'allow', {
              requiredHardSafetyFloorIds: ['secret_containment'],
            }),
          ],
          hardSafetyFacts: [safetyFact('network_access', 'secret_containment', 'satisfied')],
        }),
      );
      const forged = structuredClone(valid) as unknown as MutableDecision;
      forged.evaluations[0]!.hardSafetyEvidence[0]!.safetyFactRef = reference;
      expectDecisionErrorWithoutEcho(
        () => validateCapabilityOwnerHardSafetyDecisionSnapshot(forged),
        'ref_invalid',
        reference,
      );
    },
  );

  it('accepts an empty request set only with exact empty owner and safety sets', () => {
    const result = decideCapabilityOwnerHardSafety(
      input({ requestFacts: [], ownerDecisionFacts: [], hardSafetyFacts: [] }),
    );
    expect(result).toEqual({
      sliceRef: 'slice:phase-1f',
      boundedOutcomeRef: 'outcome:phase-1f',
      status: 'resolved',
      evaluations: [],
      routingCapabilityDecisions: [],
      evaluationEvidenceRefs: ['evidence:evaluation'],
      authoritySource: 'capability_owner_policy',
      authorityEffect: 'none',
      runtimeEffect: 'none',
    });
  });

  it('owns validation of its resolved and unresolved decision snapshot contracts', () => {
    const resolved = decideCapabilityOwnerHardSafety(input());
    const unresolved = decideCapabilityOwnerHardSafety(
      input({
        ownerDecisionFacts: [
          ownerFact('workspace_write', 'require_context', {
            requiredActionRefs: ['action:context'],
          }),
        ],
      }),
    );

    expect(validateCapabilityOwnerHardSafetyDecisionSnapshot(structuredClone(resolved))).toEqual(
      resolved,
    );
    expect(validateCapabilityOwnerHardSafetyDecisionSnapshot(structuredClone(unresolved))).toEqual(
      unresolved,
    );
    const blockedWithUnresolvedSafety = decideCapabilityOwnerHardSafety(
      input({
        ownerDecisionFacts: [
          ownerFact('workspace_write', 'block', {
            requiredHardSafetyFloorIds: ['sandbox_boundary'],
          }),
        ],
        hardSafetyFacts: [
          safetyFact('workspace_write', 'sandbox_boundary', 'unresolved', 'require_context'),
        ],
      }),
    );
    expect(
      validateCapabilityOwnerHardSafetyDecisionSnapshot(
        structuredClone(blockedWithUnresolvedSafety),
      ),
    ).toEqual(blockedWithUnresolvedSafety);

    const forged = structuredClone(unresolved) as unknown as MutableDecision;
    forged.status = 'resolved';
    delete forged.unresolvedOutcomes;
    delete forged.requiredActionRefs;
    forged.routingCapabilityDecisions = [];
    expectDecisionError(
      () => validateCapabilityOwnerHardSafetyDecisionSnapshot(forged),
      'owner_outcome_invalid',
    );

    const identityMismatch = structuredClone(resolved) as unknown as MutableDecision;
    identityMismatch.routingCapabilityDecisions[0]!.ownerRef = 'owner:different-owner';
    expectDecisionError(
      () => validateCapabilityOwnerHardSafetyDecisionSnapshot(identityMismatch),
      'identity_mismatch',
    );
  });

  it.each([
    'evidence:systemPrompt-private',
    'owner:credentialPayload-private',
    'evidence:APIKey-private',
  ])('rejects secret-shaped decision snapshot refs without value echo: %s', reference => {
    const forged = structuredClone(
      decideCapabilityOwnerHardSafety(input()),
    ) as unknown as MutableDecision;
    forged.evaluations[0]!.ownerRef = reference;
    let error: unknown;
    try {
      validateCapabilityOwnerHardSafetyDecisionSnapshot(forged);
    } catch (caught) {
      error = caught;
    }
    expect(error).toMatchObject({ reason: 'ref_invalid' });
    expect(String(error)).not.toContain(reference);
  });

  it('preserves legitimate content references in both generated and validated snapshots', () => {
    const result = decideCapabilityOwnerHardSafety(
      input({ evaluationEvidenceRefs: ['content:request-abcdef'] }),
    );
    expect(result.evaluationEvidenceRefs).toContain('content:request-abcdef');
    expect(validateCapabilityOwnerHardSafetyDecisionSnapshot(structuredClone(result))).toEqual(
      result,
    );
  });
});

interface InputOverrides {
  requestFacts?: CapabilityOwnerHardSafetyRequestFact[];
  ownerDecisionFacts?: CapabilityOwnerDecisionFact[];
  hardSafetyFacts?: RoutingHardSafetyFact[];
  evaluationEvidenceRefs?: string[];
}

function input(overrides: InputOverrides = {}): MutableInput {
  return structuredClone({
    sliceRef: 'slice:phase-1f',
    boundedOutcomeRef: 'outcome:phase-1f',
    requestFacts: overrides.requestFacts ?? [requestFact('workspace_write')],
    ownerDecisionFacts: overrides.ownerDecisionFacts ?? [ownerFact('workspace_write')],
    hardSafetyFacts: overrides.hardSafetyFacts ?? [],
    evaluationEvidenceRefs: overrides.evaluationEvidenceRefs ?? ['evidence:evaluation'],
  }) as MutableInput;
}

function requestFact(capabilityId: RoutingCapabilityId): CapabilityOwnerHardSafetyRequestFact {
  return {
    requestRef: `request:${capabilityId}`,
    derivationRef: `derivation:${capabilityId}`,
    request: {
      capabilityId,
      requirement: 'required',
      evidenceRefs: [`evidence:request:${capabilityId}`],
    },
  };
}

interface OwnerOverrides {
  authorityRequirement?: 'not_required' | 'required';
  positiveAuthorityRef?: string;
  requiredHardSafetyFloorIds?: RoutingHardSafetyFloorId[];
  requiredActionRefs?: string[];
}

function ownerFact(
  capabilityId: RoutingCapabilityId,
  outcome: CapabilityOwnerHardSafetyOutcome = 'allow',
  overrides: OwnerOverrides = {},
): CapabilityOwnerDecisionFact {
  return {
    sliceRef: 'slice:phase-1f',
    boundedOutcomeRef: 'outcome:phase-1f',
    capabilityId,
    ownerRef: `owner:${capabilityId}`,
    ownerPolicyRef: `owner-policy:${capabilityId}`,
    ownerDecisionRef: `owner-decision:${capabilityId}`,
    outcome,
    authorityRequirement: overrides.authorityRequirement ?? 'not_required',
    ...(overrides.positiveAuthorityRef
      ? { positiveAuthorityRef: overrides.positiveAuthorityRef }
      : {}),
    requiredHardSafetyFloorIds: overrides.requiredHardSafetyFloorIds ?? [],
    ...(overrides.requiredActionRefs ? { requiredActionRefs: overrides.requiredActionRefs } : {}),
    causationRefs: [`request:${capabilityId}`, `derivation:${capabilityId}`],
    evidenceRefs: [`evidence:owner:${capabilityId}`],
  };
}

function safetyFact(
  capabilityId: RoutingCapabilityId,
  floorId: RoutingHardSafetyFloorId,
  assessment: RoutingHardSafetyFact['assessment'],
  unresolvedOutcome: 'require_context' | 'require_approval' = 'require_context',
  evidenceRefs: string[] = [`evidence:safety:${capabilityId}:${floorId}`],
): MutableSafetyFact {
  const common = {
    sliceRef: 'slice:phase-1f',
    boundedOutcomeRef: 'outcome:phase-1f',
    capabilityId,
    safetyFactRef: `safety:${capabilityId}:${floorId}`,
    floorId,
    causationRefs: [
      `request:${capabilityId}`,
      `derivation:${capabilityId}`,
      `owner-decision:${capabilityId}`,
    ],
    evidenceRefs,
  };
  return (
    assessment === 'unresolved'
      ? {
          ...common,
          assessment,
          unresolvedOutcome,
          requiredActionRefs: [`action:${capabilityId}:${floorId}`],
        }
      : { ...common, assessment }
  ) as MutableSafetyFact;
}

function expectDecisionError(
  action: () => unknown,
  reason: CapabilityOwnerHardSafetyDecisionErrorReason,
): void {
  expect(action).toThrowError(
    expect.objectContaining({
      name: 'CapabilityOwnerHardSafetyDecisionError',
      reason,
      wouldBlock: true,
      authorityEffect: 'none',
      runtimeEffect: 'none',
    }),
  );
}

function expectDecisionErrorWithoutEcho(
  action: () => unknown,
  reason: CapabilityOwnerHardSafetyDecisionErrorReason,
  rejectedValue: string,
): void {
  let error: unknown;
  try {
    action();
  } catch (caught) {
    error = caught;
  }
  expect(error).toMatchObject({
    name: 'CapabilityOwnerHardSafetyDecisionError',
    reason,
    wouldBlock: true,
  });
  expect(String(error)).not.toContain(rejectedValue);
}

function expectDeeplyFrozen(value: unknown): void {
  if (typeof value !== 'object' || value === null) return;
  expect(Object.isFrozen(value)).toBe(true);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) expectDeeplyFrozen(descriptor.value);
  }
}

type Mutable<T> = {
  -readonly [Key in keyof T]: T[Key] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[Key] extends object
      ? Mutable<T[Key]>
      : T[Key];
};

type MutableInput = Mutable<CapabilityOwnerHardSafetyDecisionInput>;
type MutableSafetyFact = Mutable<RoutingHardSafetyFact>;
type MutableDecision = Mutable<ReturnType<typeof decideCapabilityOwnerHardSafety>> & {
  status: 'resolved' | 'unresolved';
  unresolvedOutcomes?: Array<'require_context' | 'require_approval'>;
  requiredActionRefs?: string[];
};
