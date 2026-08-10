import { describe, expect, it } from 'vitest';
import {
  EXECUTION_MODE_REASSESSMENT_CHECKPOINT_KINDS,
  EXECUTION_MODE_REASSESSMENT_DECISION_ACTIONS,
  EXECUTION_MODE_REASSESSMENT_DECISION_STATUSES,
  EXECUTION_MODE_REASSESSMENT_MODES,
  EXECUTION_MODE_REASSESSMENT_POLICY_CODES,
  EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER,
  EXECUTION_MODE_REASSESSMENT_REQUESTED_ACTIONS,
  EXECUTION_MODE_REASSESSMENT_SESSION_CONTROL_TRIGGERS,
  EXECUTION_MODE_REASSESSMENT_SESSION_LIFECYCLES,
  assessExecutionModeReassessment,
  type ExecutionModeReassessmentInput,
  type ExecutionModeReassessmentPrimaryMode,
} from '../domain/execution-routing/index.js';
import { runtimeOpaqueReferenceFrom } from '../domain/reference/runtime-opaque-reference.js';

describe('execution-mode reassessment policy', () => {
  it('publishes exact closed mode, ladder, checkpoint, action, lifecycle, status, and policy vocabularies', () => {
    expect(EXECUTION_MODE_REASSESSMENT_MODES).toEqual([
      'communication',
      'investigation',
      'single_task',
      'loop',
      'orchestration',
      'session_control',
    ]);
    expect(EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER).toEqual([
      'communication',
      'investigation',
      'single_task',
      'loop',
      'orchestration',
    ]);
    expect(EXECUTION_MODE_REASSESSMENT_CHECKPOINT_KINDS).toEqual([
      'initial_selection',
      'active_reassessment',
      'session_control',
    ]);
    expect(EXECUTION_MODE_REASSESSMENT_REQUESTED_ACTIONS).toEqual([
      'select_initial',
      'reassess',
      'enter_session_control',
      'resume',
      'retry',
    ]);
    expect(EXECUTION_MODE_REASSESSMENT_SESSION_CONTROL_TRIGGERS).toHaveLength(4);
    expect(EXECUTION_MODE_REASSESSMENT_SESSION_LIFECYCLES).toEqual([
      'nonterminal_resumable',
      'nonterminal_not_resumable',
      'terminal',
      'unknown',
    ]);
    expect(EXECUTION_MODE_REASSESSMENT_DECISION_STATUSES).toEqual([
      'recommended',
      'unresolved',
      'blocked',
    ]);
    expect(EXECUTION_MODE_REASSESSMENT_DECISION_ACTIONS).toEqual([
      'select_initial',
      'stay',
      'promote_adjacent',
      'enter_session_control',
      'resume_suspended',
      'none',
    ]);
    expect(EXECUTION_MODE_REASSESSMENT_POLICY_CODES).toContain('session_revision_stale');

    for (const vocabulary of [
      EXECUTION_MODE_REASSESSMENT_MODES,
      EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER,
      EXECUTION_MODE_REASSESSMENT_CHECKPOINT_KINDS,
      EXECUTION_MODE_REASSESSMENT_REQUESTED_ACTIONS,
      EXECUTION_MODE_REASSESSMENT_SESSION_CONTROL_TRIGGERS,
      EXECUTION_MODE_REASSESSMENT_SESSION_LIFECYCLES,
      EXECUTION_MODE_REASSESSMENT_DECISION_STATUSES,
      EXECUTION_MODE_REASSESSMENT_DECISION_ACTIONS,
      EXECUTION_MODE_REASSESSMENT_POLICY_CODES,
    ]) {
      expect(Object.isFrozen(vocabulary)).toBe(true);
    }
  });

  it.each(EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER)(
    'directly recommends normalized initial primary mode %s',
    requestedMode => {
      expect(decide(initialInput(requestedMode))).toMatchObject({
        status: 'recommended',
        checkpointKind: 'initial_selection',
        requestedAction: 'select_initial',
        requestedMode,
        recommendedMode: requestedMode,
        decisionAction: 'select_initial',
        policyCode: 'initial_primary_mode_recommended',
        authorityEffect: 'none',
        runtimeEffect: 'none',
      });
    },
  );

  it('keeps an active primary mode unchanged when the requested target is current', () => {
    expect(decide(activeInput('single_task', 'single_task'))).toMatchObject({
      status: 'recommended',
      currentMode: 'single_task',
      recommendedMode: 'single_task',
      decisionAction: 'stay',
      policyCode: 'active_primary_mode_stay',
      sessionRevision: 7,
    });
  });

  it.each([
    ['communication', 'investigation'],
    ['investigation', 'single_task'],
    ['single_task', 'loop'],
    ['loop', 'orchestration'],
  ] as const)('recommends only adjacent active promotion from %s to %s', (current, requested) => {
    expect(decide(activeInput(current, requested))).toMatchObject({
      status: 'recommended',
      currentMode: current,
      requestedMode: requested,
      recommendedMode: requested,
      decisionAction: 'promote_adjacent',
      policyCode: 'active_primary_mode_adjacent_promotion',
    });
  });

  it('reduces a multi-rank active request to the next adjacent primary mode', () => {
    expect(decide(activeInput('communication', 'orchestration'))).toMatchObject({
      status: 'recommended',
      requestedMode: 'orchestration',
      recommendedMode: 'investigation',
      decisionAction: 'promote_adjacent',
      policyCode: 'active_primary_mode_target_bounded_to_adjacent',
    });
  });

  it('never recommends demotion and instead holds the current primary mode', () => {
    expect(decide(activeInput('loop', 'investigation'))).toMatchObject({
      status: 'recommended',
      requestedMode: 'investigation',
      recommendedMode: 'loop',
      decisionAction: 'stay',
      policyCode: 'active_demotion_held_at_current',
    });
  });

  it('holds top-level orchestration because no higher primary rank exists', () => {
    expect(decide(activeInput('orchestration', 'orchestration'))).toMatchObject({
      status: 'recommended',
      recommendedMode: 'orchestration',
      decisionAction: 'stay',
      policyCode: 'active_primary_mode_stay',
    });
  });

  it.each(EXECUTION_MODE_REASSESSMENT_SESSION_CONTROL_TRIGGERS)(
    'enters the explicit session-control branch for closed trigger %s',
    sessionControlTrigger => {
      const input = activeInput('loop', 'session_control');
      input.requestedAction = 'enter_session_control';
      input.sessionControlTrigger = sessionControlTrigger;

      expect(decide(input)).toMatchObject({
        status: 'recommended',
        currentMode: 'loop',
        recommendedMode: 'session_control',
        decisionAction: 'enter_session_control',
        policyCode: 'session_control_entry_recommended',
      });
    },
  );

  it('resumes only the explicitly suspended primary mode at the matching revision', () => {
    expect(decide(resumeInput('single_task'))).toMatchObject({
      status: 'recommended',
      checkpointKind: 'session_control',
      currentMode: 'session_control',
      recommendedMode: 'single_task',
      decisionAction: 'resume_suspended',
      policyCode: 'session_control_resume_recommended',
      sessionRevision: 7,
    });
  });

  it('keeps retry distinct from resume even when all resume material is present', () => {
    const input = resumeInput('loop');
    input.requestedAction = 'retry';

    expect(decide(input)).toMatchObject({
      status: 'unresolved',
      decisionAction: 'none',
      policyCode: 'retry_is_not_resume',
    });
    expect(decide(input)).not.toHaveProperty('recommendedMode');
  });

  it.each(['nonterminal_not_resumable', 'terminal'] as const)(
    'does not resume a %s lifecycle',
    sessionLifecycle => {
      const input = resumeInput('investigation');
      input.sessionLifecycle = sessionLifecycle;

      expect(decide(input)).toMatchObject({
        status: 'blocked',
        decisionAction: 'none',
        policyCode: 'session_not_resumable',
      });
      expect(decide(input)).not.toHaveProperty('recommendedMode');
    },
  );

  it('requires a suspended primary mode for resume', () => {
    const input = resumeInput('loop');
    delete input.suspendedPrimaryMode;

    expect(decide(input)).toMatchObject({
      status: 'unresolved',
      policyCode: 'suspended_primary_mode_unresolved',
    });
  });

  it.each(['currentSessionRevision', 'expectedSessionRevision'] as const)(
    'returns a typed unresolved decision when %s is missing',
    field => {
      const input = resumeInput('loop');
      delete input[field];

      expect(decide(input)).toMatchObject({
        status: 'unresolved',
        policyCode: 'session_revision_missing',
      });
    },
  );

  it('rejects stale revisions for active reassessment and resume', () => {
    for (const input of [activeInput('single_task', 'loop'), resumeInput('single_task')]) {
      input.expectedSessionRevision = 8;
      expect(decide(input)).toMatchObject({
        status: 'unresolved',
        policyCode: 'session_revision_stale',
      });
    }
  });

  it.each([
    ['checkpointKind', 'unknown_checkpoint', 'checkpoint_kind_unresolved'],
    ['requestedAction', 'unknown_action', 'requested_action_unresolved'],
    ['requestedMode', 'unknown_mode', 'requested_mode_unresolved'],
  ] as const)('types unknown %s vocabulary as unresolved', (field, value, policyCode) => {
    const input = activeInput('single_task', 'loop') as unknown as Record<string, unknown>;
    input[field] = value;

    expect(decide(input)).toMatchObject({ status: 'unresolved', policyCode });
  });

  it('types missing and unknown context material as unresolved', () => {
    for (const contextStatus of [undefined, 'unknown', 'unrecognized']) {
      const input = activeInput('single_task', 'loop') as unknown as Record<string, unknown>;
      if (contextStatus === undefined) delete input.contextStatus;
      else input.contextStatus = contextStatus;
      expect(decide(input)).toMatchObject({
        status: 'unresolved',
        policyCode: 'context_material_unresolved',
      });
    }
  });

  it('returns explicit typed decisions for capability, budget, context, safety, and owner insufficiency', () => {
    const cases = [
      ['capabilityStatus', 'insufficient', 'blocked', 'capability_insufficient'],
      ['budgetStatus', 'insufficient', 'blocked', 'budget_insufficient'],
      ['contextStatus', 'insufficient', 'unresolved', 'context_insufficient'],
      ['hardSafetyStatus', 'blocked', 'blocked', 'hard_safety_blocked'],
      ['ownerStatus', 'denied', 'blocked', 'owner_denied'],
    ] as const;

    for (const [field, value, status, policyCode] of cases) {
      const input = activeInput('single_task', 'loop');
      (input as unknown as Record<string, unknown>)[field] = value;
      expect(decide(input)).toMatchObject({ status, policyCode, decisionAction: 'none' });
      expect(decide(input)).not.toHaveProperty('recommendedMode');
    }
  });

  it('applies hard-safety, owner, capability, budget, then context precedence', () => {
    const input = activeInput('single_task', 'loop');
    input.hardSafetyStatus = 'blocked';
    input.ownerStatus = 'denied';
    input.capabilityStatus = 'insufficient';
    input.budgetStatus = 'insufficient';
    input.contextStatus = 'insufficient';
    expect(decide(input).policyCode).toBe('hard_safety_blocked');

    input.hardSafetyStatus = 'satisfied';
    expect(decide(input).policyCode).toBe('owner_denied');
    input.ownerStatus = 'authorized';
    expect(decide(input).policyCode).toBe('capability_insufficient');
    input.capabilityStatus = 'sufficient';
    expect(decide(input).policyCode).toBe('budget_insufficient');
    input.budgetStatus = 'sufficient';
    expect(decide(input).policyCode).toBe('context_insufficient');
  });

  it('always reports no authority and no runtime effect for every decision status', () => {
    const inputs = [
      initialInput('communication'),
      activeInput('single_task', 'loop'),
      resumeInput('loop'),
    ];
    inputs[1]!.hardSafetyStatus = 'blocked';
    inputs[2]!.sessionLifecycle = 'unknown';

    for (const input of inputs) {
      expect(decide(input)).toMatchObject({ authorityEffect: 'none', runtimeEffect: 'none' });
    }
  });

  it('is provider independent and rejects callbacks, provider identities, and extra material', () => {
    const input = {
      ...activeInput('single_task', 'loop'),
      providerId: 'provider:any',
      callback: () => 'orchestration',
    };

    expect(decide(input)).toEqual({
      status: 'unresolved',
      decisionAction: 'none',
      policyCode: 'input_material_unresolved',
      evidenceRefs: [],
      authorityEffect: 'none',
      runtimeEffect: 'none',
    });
  });

  it.each(['providerId', 'rawEvidence'] as const)(
    'rejects non-enumerable extra own key %s at the input boundary',
    field => {
      const input = activeInput('single_task', 'loop');
      Object.defineProperty(input, field, {
        value: 'caller-controlled-material',
        enumerable: false,
      });

      expectInputMaterialUnresolved(input);
    },
  );

  it('rejects symbol own keys at the input boundary', () => {
    const input = activeInput('single_task', 'loop');
    Object.defineProperty(input, Symbol('provider-identity'), {
      value: 'provider:any',
      enumerable: true,
    });

    expectInputMaterialUnresolved(input);
  });

  it('rejects accessor descriptors without invoking their getter or setter', () => {
    const input = activeInput('single_task', 'loop');
    let getterCalls = 0;
    let setterCalls = 0;
    Object.defineProperty(input, 'requestedMode', {
      enumerable: true,
      get() {
        getterCalls += 1;
        return 'orchestration';
      },
      set() {
        setterCalls += 1;
      },
    });

    expectInputMaterialUnresolved(input);
    expect(getterCalls).toBe(0);
    expect(setterCalls).toBe(0);
  });

  it('does not invoke an inherited accessor for a missing optional field', () => {
    const input = resumeInput('single_task');
    const originalDescriptor = Object.getOwnPropertyDescriptor(Object.prototype, 'requestedMode');
    let getterCalls = 0;
    let snapshot: ReturnType<typeof decide>;

    Object.defineProperty(Object.prototype, 'requestedMode', {
      configurable: true,
      get() {
        getterCalls += 1;
        return 'orchestration';
      },
    });
    try {
      snapshot = decide(input);
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(Object.prototype, 'requestedMode', originalDescriptor);
      } else {
        Reflect.deleteProperty(Object.prototype, 'requestedMode');
      }
    }

    expect(getterCalls).toBe(0);
    expect(snapshot).toMatchObject({
      status: 'recommended',
      recommendedMode: 'single_task',
      policyCode: 'session_control_resume_recommended',
    });
    expect(snapshot).not.toHaveProperty('requestedMode');
  });

  it.each([
    ['a session reference', [runtimeOpaqueReferenceFrom('session:not-evidence')]],
    [
      'mixed evidence and session references',
      [
        runtimeOpaqueReferenceFrom('evidence:valid'),
        runtimeOpaqueReferenceFrom('session:not-evidence'),
      ],
    ],
  ] as const)('rejects %s in evidenceRefs', (_caseName, evidenceRefs) => {
    const input = activeInput('single_task', 'loop');
    input.evidenceRefs = [...evidenceRefs];

    expect(decide(input)).toEqual({
      status: 'unresolved',
      checkpointKind: 'active_reassessment',
      requestedAction: 'reassess',
      decisionAction: 'none',
      policyCode: 'evidence_unresolved',
      evidenceRefs: [],
      authorityEffect: 'none',
      runtimeEffect: 'none',
    });
  });

  it('preserves, deduplicates, and sorts valid evidence references', () => {
    const input = activeInput('single_task', 'loop');
    input.evidenceRefs = [
      runtimeOpaqueReferenceFrom('evidence:zeta'),
      runtimeOpaqueReferenceFrom('evidence:alpha'),
      runtimeOpaqueReferenceFrom('evidence:zeta'),
    ];

    expect(decide(input).evidenceRefs).toEqual(['evidence:alpha', 'evidence:zeta']);
  });

  it('normalizes evidence references without reading the caller-controlled length property', () => {
    const input = activeInput('single_task', 'loop');
    let lengthGetterCalls = 0;
    input.evidenceRefs = new Proxy(input.evidenceRefs, {
      get(target, property, receiver) {
        if (property === 'length') {
          lengthGetterCalls += 1;
          throw new Error('caller-controlled length getter must not run');
        }
        return Reflect.get(target, property, receiver);
      },
    });

    expect(decide(input)).toMatchObject({
      status: 'recommended',
      policyCode: 'active_primary_mode_adjacent_promotion',
      evidenceRefs: ['evidence:reassessment'],
    });
    expect(lengthGetterCalls).toBe(0);
  });

  it('fails closed when evidence length descriptor lookup throws', () => {
    const input = activeInput('single_task', 'loop');
    input.evidenceRefs = new Proxy(input.evidenceRefs, {
      getOwnPropertyDescriptor(target, property) {
        if (property === 'length') throw new Error('length descriptor unavailable');
        return Reflect.getOwnPropertyDescriptor(target, property);
      },
    });

    expectEvidenceReferencesUnresolved(input);
  });

  it('fails closed when evidence own-key inspection throws', () => {
    const input = activeInput('single_task', 'loop');
    input.evidenceRefs = new Proxy(input.evidenceRefs, {
      ownKeys() {
        throw new Error('own keys unavailable');
      },
    });

    expectEvidenceReferencesUnresolved(input);
  });

  it('fails closed when an evidence index descriptor lookup throws', () => {
    const input = activeInput('single_task', 'loop');
    input.evidenceRefs = new Proxy(input.evidenceRefs, {
      getOwnPropertyDescriptor(target, property) {
        if (property === '0') throw new Error('index descriptor unavailable');
        return Reflect.getOwnPropertyDescriptor(target, property);
      },
    });

    expectEvidenceReferencesUnresolved(input);
  });

  it('rejects accessor-backed evidence without invoking the numeric getter', () => {
    const input = activeInput('single_task', 'loop');
    let getterCalls = 0;
    Object.defineProperty(input.evidenceRefs, '0', {
      configurable: true,
      enumerable: true,
      get() {
        getterCalls += 1;
        return runtimeOpaqueReferenceFrom('evidence:accessor');
      },
    });

    expectEvidenceReferencesUnresolved(input);
    expect(getterCalls).toBe(0);
  });

  it('rejects sparse evidence arrays', () => {
    const input = activeInput('single_task', 'loop');
    input.evidenceRefs = new Array(1) as MutableInput['evidenceRefs'];

    expectEvidenceReferencesUnresolved(input);
  });

  it('rejects evidence arrays with extra string or symbol own keys', () => {
    for (const extraKey of ['provider', Symbol('provider')] as const) {
      const input = activeInput('single_task', 'loop');
      Object.defineProperty(input.evidenceRefs, extraKey, {
        configurable: true,
        enumerable: false,
        value: 'caller-controlled',
      });

      expectEvidenceReferencesUnresolved(input);
    }
  });

  it.each(['resume', 'retry'] as const)(
    'rejects contradictory requestedMode material on session-control %s',
    requestedAction => {
      const input = resumeInput('single_task');
      input.requestedAction = requestedAction;
      (input as unknown as Record<string, unknown>).requestedMode = 'loop';

      const snapshot = expectInputMaterialUnresolved(input);
      expect(snapshot).not.toHaveProperty('requestedMode');
      expect(snapshot).not.toHaveProperty('recommendedMode');
    },
  );

  it('keeps retry distinct from resume when its material is otherwise applicable', () => {
    const input = resumeInput('loop');
    input.requestedAction = 'retry';

    expect(decide(input)).toMatchObject({
      status: 'unresolved',
      policyCode: 'retry_is_not_resume',
      decisionAction: 'none',
    });
  });

  it('rejects a session-entry-only trigger on resume', () => {
    const input = resumeInput('single_task');
    input.sessionControlTrigger = 'pause_requested';

    expectInputMaterialUnresolved(input);
  });

  const compatiblePairPolicyCodes = new Map<string, string>([
    ['initial_selection/select_initial', 'initial_primary_mode_recommended'],
    ['active_reassessment/reassess', 'active_primary_mode_adjacent_promotion'],
    ['active_reassessment/enter_session_control', 'session_control_entry_recommended'],
    ['session_control/resume', 'session_control_resume_recommended'],
    ['session_control/retry', 'retry_is_not_resume'],
  ]);
  const recognizedPairMatrix = EXECUTION_MODE_REASSESSMENT_CHECKPOINT_KINDS.flatMap(
    checkpointKind =>
      EXECUTION_MODE_REASSESSMENT_REQUESTED_ACTIONS.map(requestedAction => {
        const pair = `${checkpointKind}/${requestedAction}`;
        return [checkpointKind, requestedAction, compatiblePairPolicyCodes.get(pair)] as const;
      }),
  );

  it.each(recognizedPairMatrix)(
    'fails closed across the recognized checkpoint/action matrix for %s/%s',
    (checkpointKind, requestedAction, compatiblePolicyCode) => {
      const input = recognizedPairInput(checkpointKind, requestedAction);

      if (compatiblePolicyCode) {
        expect(decide(input)).toMatchObject({
          checkpointKind,
          requestedAction,
          policyCode: compatiblePolicyCode,
        });
        return;
      }

      const snapshot = expectInputMaterialUnresolved(input);
      for (const callerControlledField of [
        'checkpointKind',
        'requestedAction',
        'currentMode',
        'requestedMode',
        'recommendedMode',
        'sessionRef',
        'sessionRevision',
      ]) {
        expect(snapshot).not.toHaveProperty(callerControlledField);
      }
    },
  );

  it.each([
    ['initial selection', initialInput('single_task'), 'currentMode', 'communication'],
    [
      'active reassessment',
      activeInput('single_task', 'loop'),
      'sessionControlTrigger',
      'pause_requested',
    ],
    [
      'session-control entry',
      (() => {
        const input = activeInput('single_task', 'session_control');
        input.requestedAction = 'enter_session_control';
        input.sessionControlTrigger = 'pause_requested';
        return input;
      })(),
      'suspendedPrimaryMode',
      'single_task',
    ],
  ] as const)('rejects irrelevant optional material for %s', (_caseName, input, field, value) => {
    (input as unknown as Record<string, unknown>)[field] = value;
    expectInputMaterialUnresolved(input);
  });

  it('keeps public decision snapshots free of unrestricted text material', () => {
    const snapshot = decide(activeInput('single_task', 'orchestration'));
    const serialized = JSON.stringify(snapshot);

    for (const forbiddenKey of [
      'reason',
      'rationale',
      'analysis',
      'thinking',
      'prompt',
      'modelOutput',
      'rawEvidence',
      'content',
      'message',
    ]) {
      expect(serialized).not.toContain(JSON.stringify(forbiddenKey));
    }
  });

  it('produces value-equal decisions for repeated normalized input', () => {
    const input = activeInput('investigation', 'orchestration');
    expect(decide(input)).toEqual(decide(input));
  });

  it('isolates decisions from later source-input mutation', () => {
    const input = activeInput('investigation', 'loop');
    const decision = assessExecutionModeReassessment(input);
    input.requestedMode = 'communication';
    input.evidenceRefs.push(runtimeOpaqueReferenceFrom('evidence:later'));

    expect(decision.snapshot()).toMatchObject({
      requestedMode: 'loop',
      recommendedMode: 'single_task',
      evidenceRefs: ['evidence:reassessment'],
    });
  });

  it('returns deeply immutable snapshots whose caller-visible collections cannot affect later reads', () => {
    const decision = assessExecutionModeReassessment(activeInput('single_task', 'loop'));
    const first = decision.snapshot();

    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.evidenceRefs)).toBe(true);
    expect(() => (first.evidenceRefs as unknown as string[]).push('evidence:mutation')).toThrow();
    expect(decision.snapshot()).toEqual(first);
    expect(decision.snapshot()).not.toBe(first);
  });

  it('is exported through the execution-routing domain entry', () => {
    expect(typeof assessExecutionModeReassessment).toBe('function');
  });
});

type MutableInput = {
  -readonly [K in keyof ExecutionModeReassessmentInput]: K extends 'evidenceRefs'
    ? ReturnType<typeof runtimeOpaqueReferenceFrom>[]
    : ExecutionModeReassessmentInput[K];
};

function initialInput(requestedMode: ExecutionModeReassessmentPrimaryMode): MutableInput {
  return {
    checkpointKind: 'initial_selection',
    requestedAction: 'select_initial',
    requestedMode,
    contextStatus: 'sufficient',
    capabilityStatus: 'sufficient',
    budgetStatus: 'sufficient',
    hardSafetyStatus: 'satisfied',
    ownerStatus: 'authorized',
    evidenceRefs: [runtimeOpaqueReferenceFrom('evidence:initial-selection')],
  };
}

function activeInput(
  currentMode: ExecutionModeReassessmentPrimaryMode,
  requestedMode: ExecutionModeReassessmentInput['requestedMode'],
): MutableInput {
  return {
    checkpointKind: 'active_reassessment',
    requestedAction: 'reassess',
    currentMode,
    requestedMode,
    sessionRef: runtimeOpaqueReferenceFrom('session:active'),
    currentSessionRevision: 7,
    expectedSessionRevision: 7,
    contextStatus: 'sufficient',
    capabilityStatus: 'sufficient',
    budgetStatus: 'sufficient',
    hardSafetyStatus: 'satisfied',
    ownerStatus: 'authorized',
    evidenceRefs: [runtimeOpaqueReferenceFrom('evidence:reassessment')],
  };
}

function resumeInput(suspendedPrimaryMode: ExecutionModeReassessmentPrimaryMode): MutableInput {
  return {
    checkpointKind: 'session_control',
    requestedAction: 'resume',
    currentMode: 'session_control',
    suspendedPrimaryMode,
    sessionLifecycle: 'nonterminal_resumable',
    sessionRef: runtimeOpaqueReferenceFrom('session:active'),
    currentSessionRevision: 7,
    expectedSessionRevision: 7,
    contextStatus: 'sufficient',
    capabilityStatus: 'sufficient',
    budgetStatus: 'sufficient',
    hardSafetyStatus: 'satisfied',
    ownerStatus: 'authorized',
    evidenceRefs: [runtimeOpaqueReferenceFrom('evidence:resume')],
  };
}

function recognizedPairInput(
  checkpointKind: (typeof EXECUTION_MODE_REASSESSMENT_CHECKPOINT_KINDS)[number],
  requestedAction: (typeof EXECUTION_MODE_REASSESSMENT_REQUESTED_ACTIONS)[number],
): MutableInput {
  if (checkpointKind === 'initial_selection') {
    const input = initialInput('single_task');
    input.requestedAction = requestedAction;
    return input;
  }

  if (checkpointKind === 'active_reassessment') {
    const input = activeInput(
      'single_task',
      requestedAction === 'enter_session_control' ? 'session_control' : 'loop',
    );
    input.requestedAction = requestedAction;
    if (requestedAction === 'enter_session_control') {
      input.sessionControlTrigger = 'pause_requested';
    }
    return input;
  }

  const input = resumeInput('single_task');
  input.requestedAction = requestedAction;
  return input;
}

function decide(input: unknown) {
  return assessExecutionModeReassessment(input).snapshot();
}

function expectInputMaterialUnresolved(input: unknown) {
  const snapshot = decide(input);
  expect(snapshot).toEqual({
    status: 'unresolved',
    decisionAction: 'none',
    policyCode: 'input_material_unresolved',
    evidenceRefs: [],
    authorityEffect: 'none',
    runtimeEffect: 'none',
  });
  return snapshot;
}

function expectEvidenceReferencesUnresolved(input: unknown) {
  const snapshot = decide(input);
  expect(snapshot).toEqual({
    status: 'unresolved',
    checkpointKind: 'active_reassessment',
    requestedAction: 'reassess',
    decisionAction: 'none',
    policyCode: 'evidence_unresolved',
    evidenceRefs: [],
    authorityEffect: 'none',
    runtimeEffect: 'none',
  });
  return snapshot;
}
