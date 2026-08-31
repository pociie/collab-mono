import { describe, expect, it } from 'vitest';
import {
  OPERATING_SHAPE_MISSING_CONTEXT_KINDS,
  OPERATING_SHAPE_PRECEDENCE,
  SESSION_CONTROL_ACTIONS,
  selectOperatingShape,
  type OperatingShapeSelectionError,
  type OperatingShapeSelectionInput,
} from '../domain/execution-routing/index.js';

describe('operating-shape selection policy', () => {
  it('exposes the exact precedence and session-control vocabulary as frozen values', () => {
    expect(OPERATING_SHAPE_PRECEDENCE).toEqual([
      'session_control',
      'orchestration',
      'loop',
      'single_task',
      'investigation',
      'communication',
    ]);
    expect(SESSION_CONTROL_ACTIONS).toEqual([
      'observe',
      'pause',
      'resume',
      'cancel',
      'retry',
      'recover',
      'transfer',
      'archive',
    ]);
    expect(OPERATING_SHAPE_MISSING_CONTEXT_KINDS).toContain('expected_revision');
    expect(Object.isFrozen(OPERATING_SHAPE_PRECEDENCE)).toBe(true);
    expect(Object.isFrozen(SESSION_CONTROL_ACTIONS)).toBe(true);
    expect(Object.isFrozen(OPERATING_SHAPE_MISSING_CONTEXT_KINDS)).toBe(true);
  });

  it.each([
    ['session_control', sessionControlInput()],
    ['orchestration', orchestrationInput()],
    ['loop', loopInput()],
    ['single_task', singleTaskInput()],
    ['investigation', investigationInput()],
    ['communication', communicationInput()],
  ] as const)('resolves complete %s facts without authority effects', (mode, input) => {
    expect(selectOperatingShape(input)).toEqual({
      status: 'resolved',
      candidates: [
        {
          mode,
          status: 'complete',
          selectionEvidenceRefs: [`evidence:${mode}`],
          missingContextKinds: [],
        },
      ],
      recommendedCandidate: mode,
      alternatives: [],
      authorityEffect: 'none',
    });
  });

  it('retains every complete candidate in precedence order with attributable evidence', () => {
    const input = sessionControlInput();
    input.collaboration = orchestrationInput().collaboration;
    input.iteration = loopInput().iteration;
    input.boundedTask = singleTaskInput().boundedTask;
    input.inspection = investigationInput().inspection;

    const selection = selectOperatingShape(input);

    expect(selection).toMatchObject({
      status: 'resolved',
      recommendedCandidate: 'session_control',
      alternatives: ['orchestration', 'loop', 'single_task', 'investigation'],
      authorityEffect: 'none',
    });
    expect(selection.candidates.map(candidate => candidate.mode)).toEqual([
      'session_control',
      'orchestration',
      'loop',
      'single_task',
      'investigation',
    ]);
    expect(selection.candidates.map(candidate => candidate.selectionEvidenceRefs)).toEqual([
      ['evidence:session_control'],
      ['evidence:orchestration'],
      ['evidence:loop'],
      ['evidence:single_task'],
      ['evidence:investigation'],
    ]);
  });

  it.each([
    [
      'session identity',
      () => {
        const input = sessionControlInput();
        delete input.sessionControl.sessionRef;
        return input;
      },
      ['session_ref'],
    ],
    [
      'mutating session revision',
      () => {
        const input = sessionControlInput('cancel');
        delete input.sessionControl.expectedRevision;
        return input;
      },
      ['expected_revision'],
    ],
    [
      'aggregation requirement',
      () => {
        const input = orchestrationInput();
        input.collaboration.aggregationRequirement = 'unknown';
        delete input.collaboration.dependencyShapeRef;
        return input;
      },
      ['aggregation_requirement'],
    ],
    [
      'dependency shape',
      () => {
        const input = orchestrationInput();
        delete input.collaboration.dependencyShapeRef;
        return input;
      },
      ['dependency_shape'],
    ],
    [
      'bounded iteration and stop condition',
      () => {
        const input = loopInput();
        delete input.iteration.boundedPhaseCount;
        input.iteration.stopConditionRefs = [];
        return input;
      },
      ['bounded_iteration_count', 'stop_condition'],
    ],
    [
      'task primary boundary',
      () => {
        const input = singleTaskInput();
        delete input.boundedTask.primaryTaskBoundaryRef;
        return input;
      },
      ['primary_task_boundary'],
    ],
    [
      'task output contract',
      () => {
        const input = singleTaskInput();
        delete input.boundedTask.outputContractRef;
        return input;
      },
      ['output_contract'],
    ],
    [
      'inspection mutation intent',
      () => {
        const input = investigationInput();
        input.inspection.mutationIntent = 'unknown';
        return input;
      },
      ['mutation_intent'],
    ],
  ] as const)(
    'does not fall through when higher-precedence %s context is missing',
    (_label, createInput, missingContextKinds) => {
      const input = createInput();
      const missingKind = missingContextKinds[0];
      if (
        missingKind === 'session_ref' ||
        missingKind === 'expected_revision' ||
        missingKind === 'aggregation_requirement' ||
        missingKind === 'dependency_shape' ||
        missingKind === 'bounded_iteration_count'
      ) {
        input.boundedTask = singleTaskInput().boundedTask;
      } else if (missingKind === 'primary_task_boundary' || missingKind === 'output_contract') {
        input.inspection = investigationInput().inspection;
      }

      const selection = selectOperatingShape(input);

      expect(selection).toMatchObject({
        status: 'unresolved',
        unresolvedOutcome: 'require_context',
        missingContextKinds,
        authorityEffect: 'none',
      });
      if (missingKind !== 'mutation_intent') {
        expect(selection.candidates).toContainEqual(
          expect.objectContaining({ status: 'complete' }),
        );
      }
      expect(selection).not.toHaveProperty('recommendedCandidate');
    },
  );

  it('requires aggregation and a known dependency shape before orchestration', () => {
    const noAggregation = orchestrationInput();
    noAggregation.collaboration.aggregationRequirement = 'not_required';
    delete noAggregation.collaboration.dependencyShapeRef;
    noAggregation.boundedTask = singleTaskInput().boundedTask;

    expect(selectOperatingShape(noAggregation)).toMatchObject({
      status: 'resolved',
      recommendedCandidate: 'single_task',
    });

    const oneContribution = orchestrationInput();
    oneContribution.collaboration.assignmentCount = 1;
    oneContribution.collaboration.independentValidatorCount = 0;
    oneContribution.boundedTask = singleTaskInput().boundedTask;
    expect(selectOperatingShape(oneContribution)).toMatchObject({
      status: 'resolved',
      recommendedCandidate: 'single_task',
    });
  });

  it.each([
    'assignmentCount',
    'specialistCount',
    'independentValidatorCount',
    'branchCount',
    'leadCount',
  ] as const)('recognizes multiple bounded %s contribution units', countKind => {
    const input = orchestrationInput();
    input.collaboration.assignmentCount = 0;
    input.collaboration.independentValidatorCount = 0;
    input.collaboration[countKind] = 2;

    expect(selectOperatingShape(input)).toMatchObject({
      status: 'resolved',
      recommendedCandidate: 'orchestration',
    });
  });

  it('omits an incomplete weaker signal from a resolved candidate set', () => {
    const input = sessionControlInput();
    input.iteration = {
      checkpointed: true,
      iterative: false,
      multiPhase: false,
      stopConditionRefs: [],
      evidenceRefs: ['evidence:incomplete-loop'],
    };

    const selection = selectOperatingShape(input);

    expect(selection).toMatchObject({
      status: 'resolved',
      recommendedCandidate: 'session_control',
      alternatives: [],
    });
    expect(selection.candidates.map(candidate => candidate.mode)).toEqual(['session_control']);
  });

  it('accepts observe without a revision but requires revisions for every mutating control action', () => {
    const observe = sessionControlInput();
    delete observe.sessionControl.expectedRevision;
    expect(selectOperatingShape(observe)).toMatchObject({
      status: 'resolved',
      recommendedCandidate: 'session_control',
    });

    for (const action of SESSION_CONTROL_ACTIONS.filter(action => action !== 'observe')) {
      const input = sessionControlInput(action);
      delete input.sessionControl.expectedRevision;
      expect(selectOperatingShape(input)).toMatchObject({
        status: 'unresolved',
        unresolvedOutcome: 'require_context',
        missingContextKinds: ['expected_revision'],
      });
    }
  });

  it('accepts either a bounded phase count or revision count for loops', () => {
    const revisionLoop = loopInput();
    delete revisionLoop.iteration.boundedPhaseCount;
    revisionLoop.iteration.boundedRevisionCount = 3;
    expect(selectOperatingShape(revisionLoop)).toMatchObject({
      status: 'resolved',
      recommendedCandidate: 'loop',
    });
  });

  it('never treats requested mutation as investigation, execution authority, or communication', () => {
    const input = investigationInput();
    input.inspection.mutationIntent = 'requested';
    input.directResponse = communicationInput().directResponse;

    expect(selectOperatingShape(input)).toEqual({
      status: 'unresolved',
      candidates: [],
      unresolvedOutcome: 'rescope',
      missingContextKinds: ['executable_mutation_shape'],
      authorityEffect: 'none',
    });
  });

  it('allows communication only when no execution, effect, or stronger shape signal remains', () => {
    const stateful = communicationInput();
    stateful.directResponse.requiresExecutionState = true;
    expect(selectOperatingShape(stateful)).toMatchObject({
      status: 'unresolved',
      unresolvedOutcome: 'rescope',
      missingContextKinds: ['direct_response_requirements'],
    });

    const contributionSignal = communicationInput();
    contributionSignal.collaboration.assignmentCount = 1;
    contributionSignal.collaboration.evidenceRefs = ['evidence:assignment'];
    expect(selectOperatingShape(contributionSignal)).toMatchObject({
      status: 'unresolved',
      unresolvedOutcome: 'block',
      missingContextKinds: ['eligible_operating_shape'],
    });

    const iterationMaterial = communicationInput();
    iterationMaterial.iteration.boundedRevisionCount = 2;
    iterationMaterial.iteration.evidenceRefs = ['evidence:revision-count'];
    expect(selectOperatingShape(iterationMaterial)).toMatchObject({
      status: 'unresolved',
      unresolvedOutcome: 'block',
      missingContextKinds: ['eligible_operating_shape'],
    });

    const selectedSession = communicationInput();
    selectedSession.sessionControl.sessionRef = 'session:selected';
    selectedSession.sessionControl.evidenceRefs = ['evidence:selected-session'];
    expect(selectOperatingShape(selectedSession)).toMatchObject({
      status: 'unresolved',
      unresolvedOutcome: 'block',
      missingContextKinds: ['eligible_operating_shape'],
    });
  });

  it('blocks when no operating shape is eligible', () => {
    expect(selectOperatingShape(emptyInput())).toEqual({
      status: 'unresolved',
      candidates: [],
      unresolvedOutcome: 'block',
      missingContextKinds: ['eligible_operating_shape'],
      authorityEffect: 'none',
    });
  });

  it.each([
    ['session control', () => sessionControlInput(), 'sessionControl'],
    ['collaboration', () => orchestrationInput(), 'collaboration'],
    ['iteration', () => loopInput(), 'iteration'],
    ['bounded task', () => singleTaskInput(), 'boundedTask'],
    ['inspection', () => investigationInput(), 'inspection'],
    ['direct response', () => communicationInput(), 'directResponse'],
  ] as const)('requires evidence for every positive %s signal', (_label, createInput, group) => {
    const input = createInput();
    input[group].evidenceRefs = [];
    expectSelectionError(() => selectOperatingShape(input), 'evidence_empty');
  });

  it('rejects purpose, mode, topology, provider, model, agent, capability, and authority hints', () => {
    for (const key of [
      'purpose',
      'mode',
      'workstream',
      'pattern',
      'provider',
      'model',
      'agentId',
      'capabilityDecision',
      'authority',
    ]) {
      const input = communicationInput() as unknown as Record<string, unknown>;
      input[key] = 'prompt-selected:value';
      expectSelectionError(() => selectOperatingShape(input), 'material_invalid');
    }
  });

  it('rejects unknown fields, unsafe refs, invalid counts, revisions, and actions as typed errors', () => {
    const unknown = communicationInput() as unknown as Record<string, unknown>;
    unknown.extra = true;
    expectSelectionError(() => selectOperatingShape(unknown), 'material_invalid');

    const unsafeRef = singleTaskInput();
    unsafeRef.boundedTask.primaryTaskBoundaryRef = '../workspace path';
    expectSelectionError(() => selectOperatingShape(unsafeRef), 'ref_invalid');

    const count = orchestrationInput();
    count.collaboration.assignmentCount = Number.MAX_SAFE_INTEGER;
    expectSelectionError(() => selectOperatingShape(count), 'count_invalid');

    const revision = sessionControlInput('cancel');
    revision.sessionControl.expectedRevision = -1;
    expectSelectionError(() => selectOperatingShape(revision), 'revision_invalid');

    const action = sessionControlInput();
    action.sessionControl.requestedActions = ['delete'] as never[];
    expectSelectionError(() => selectOperatingShape(action), 'action_invalid');
  });

  it('rejects accessors, polluted prototypes, symbols, cycles, and replayable authority keys', () => {
    const accessor = communicationInput();
    let getterCalls = 0;
    Object.defineProperty(accessor.directResponse, 'extra', {
      enumerable: true,
      get() {
        getterCalls += 1;
        return true;
      },
    });
    expectSelectionError(() => selectOperatingShape(accessor), 'material_invalid');
    expect(getterCalls).toBe(0);

    const polluted = Object.assign(Object.create({ inherited: true }), communicationInput());
    expectSelectionError(() => selectOperatingShape(polluted), 'material_invalid');

    const symbol = communicationInput() as unknown as Record<PropertyKey, unknown>;
    symbol[Symbol('hidden')] = true;
    expectSelectionError(() => selectOperatingShape(symbol), 'material_invalid');

    const cyclic = communicationInput() as unknown as Record<string, unknown>;
    cyclic.extra = cyclic;
    expectSelectionError(() => selectOperatingShape(cyclic), 'material_invalid');

    const authority = communicationInput() as unknown as Record<string, unknown>;
    authority.accessToken = 'opaque-token';
    expectSelectionError(() => selectOperatingShape(authority), 'replayable_authority_material');
  });

  it('rejects extra own properties on normalized fact arrays', () => {
    const input = communicationInput();
    const evidenceRefs = input.directResponse.evidenceRefs as string[] & { mode?: string };
    evidenceRefs.mode = 'session_control';

    expectSelectionError(() => selectOperatingShape(input), 'material_invalid');
  });

  it('returns a deeply immutable deterministic snapshot without mutating input', () => {
    const input = sessionControlInput();
    input.boundedTask = singleTaskInput().boundedTask;
    const before = structuredClone(input);

    const first = selectOperatingShape(input);
    const second = selectOperatingShape(structuredClone(input));

    expect(input).toEqual(before);
    expect(first).toEqual(second);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.candidates)).toBe(true);
    expect(Object.isFrozen(first.candidates[0])).toBe(true);
    expect(Object.isFrozen(first.candidates[0]?.selectionEvidenceRefs)).toBe(true);
    expect(Object.isFrozen(first.candidates[0]?.missingContextKinds)).toBe(true);
    if (first.status === 'resolved') expect(Object.isFrozen(first.alternatives)).toBe(true);
  });
});

function emptyInput(): MutableOperatingShapeInput {
  return {
    sessionControl: { requestedActions: [], evidenceRefs: [] },
    collaboration: {
      assignmentCount: 0,
      specialistCount: 0,
      independentValidatorCount: 0,
      branchCount: 0,
      leadCount: 0,
      aggregationRequirement: 'not_required',
      evidenceRefs: [],
    },
    iteration: {
      checkpointed: false,
      iterative: false,
      multiPhase: false,
      stopConditionRefs: [],
      evidenceRefs: [],
    },
    boundedTask: { evidenceRefs: [] },
    inspection: { evidenceBacked: false, mutationIntent: 'none', evidenceRefs: [] },
    directResponse: {
      eligible: false,
      requiresExecutionState: false,
      requiresEffect: false,
      evidenceRefs: [],
    },
  };
}

function sessionControlInput(action: string = 'observe'): MutableOperatingShapeInput {
  const input = emptyInput();
  input.sessionControl = {
    requestedActions: [action] as MutableOperatingShapeInput['sessionControl']['requestedActions'],
    sessionRef: 'session:existing',
    expectedRevision: 7,
    evidenceRefs: ['evidence:session_control'],
  };
  return input;
}

function orchestrationInput(): MutableOperatingShapeInput {
  const input = emptyInput();
  input.collaboration = {
    assignmentCount: 1,
    specialistCount: 0,
    independentValidatorCount: 1,
    branchCount: 0,
    leadCount: 0,
    aggregationRequirement: 'required',
    dependencyShapeRef: 'dependency:generator-validator',
    evidenceRefs: ['evidence:orchestration'],
  };
  return input;
}

function loopInput(): MutableOperatingShapeInput {
  const input = emptyInput();
  input.iteration = {
    checkpointed: true,
    iterative: false,
    multiPhase: false,
    boundedPhaseCount: 2,
    stopConditionRefs: ['stop:focused-tests'],
    evidenceRefs: ['evidence:loop'],
  };
  return input;
}

function singleTaskInput(): MutableOperatingShapeInput {
  const input = emptyInput();
  input.boundedTask = {
    primaryTaskBoundaryRef: 'task:bounded-change',
    outputContractRef: 'output:source-and-test',
    evidenceRefs: ['evidence:single_task'],
  };
  return input;
}

function investigationInput(): MutableOperatingShapeInput {
  const input = emptyInput();
  input.inspection = {
    evidenceBacked: true,
    mutationIntent: 'none',
    evidenceRefs: ['evidence:investigation'],
  };
  return input;
}

function communicationInput(): MutableOperatingShapeInput {
  const input = emptyInput();
  input.directResponse = {
    eligible: true,
    requiresExecutionState: false,
    requiresEffect: false,
    evidenceRefs: ['evidence:communication'],
  };
  return input;
}

function expectSelectionError(
  action: () => unknown,
  reason: InstanceType<typeof OperatingShapeSelectionError>['reason'],
): void {
  expect(action).toThrowError(
    expect.objectContaining({ name: 'OperatingShapeSelectionError', reason, wouldBlock: true }),
  );
}

type Mutable<T> = {
  -readonly [Key in keyof T]: T[Key] extends readonly (infer Item)[]
    ? Item[]
    : T[Key] extends object
      ? Mutable<T[Key]>
      : T[Key];
};

type MutableOperatingShapeInput = Mutable<OperatingShapeSelectionInput>;
