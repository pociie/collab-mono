import { describe, expect, it, vi } from 'vitest';

import { ProjectExecutionModeTransitionContextUseCase } from '../application/project-execution-mode-transition-context.js';
import type {
  ProjectExecutionModeTransitionContextInput,
  ProjectedExecutionModeTransitionContext,
} from '../application/ports/inbound/project-execution-mode-transition-context.js';
import type {
  ActualExecutionModeContextReadResult,
  ActualExecutionModeContextReader,
} from '../application/ports/outbound/actual-execution-mode-context-reader.js';
import { EvaluateExecutionModeTransitionReadinessUseCase } from '../application/evaluate-execution-mode-transition-readiness.js';
import { runtimeOpaqueReferenceFrom } from '../domain/reference/runtime-opaque-reference.js';

describe('project execution-mode transition context', () => {
  it('projects one deterministic deeply frozen exact readiness input', async () => {
    const reader = readerReturning(attestedSource());
    const result = await new ProjectExecutionModeTransitionContextUseCase(reader).conduct(input());

    expect(result).toMatchObject({
      outcome: 'ready',
      readinessInput: {
        currentSessionRevision: 7,
        expectedSessionRevision: 7,
        currentProjectionRevision: 11,
        expectedProjectionRevision: 11,
        evidenceRefs: ['evidence:projection.input', 'evidence:projection.source'],
      },
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
    expect(reader.read).toHaveBeenCalledOnce();
    expect(reader.read).toHaveBeenCalledWith({ sessionRef: 'session:projection.runtime' });
    expectDeeplyFrozen(result);

    if (result.outcome !== 'ready') throw new Error('expected ready projection');
    expect(
      new EvaluateExecutionModeTransitionReadinessUseCase().conduct(result.readinessInput),
    ).toMatchObject({ outcome: 'allow', policyCode: 'transition_ready' });
  });

  it.each([
    ['source_unavailable', { status: 'unavailable', reason: 'source_unavailable' }],
    ['session_not_found', { status: 'unavailable', reason: 'session_not_found' }],
    ['execution_context_missing', { status: 'unavailable', reason: 'execution_context_missing' }],
    ['checkpoint_missing', { status: 'unavailable', reason: 'checkpoint_missing' }],
  ] as const)('preserves typed source distinction %s', async (code, source) => {
    expect(await project(input(), source)).toEqual(blocked(code));
  });

  it('maps a reader throw to source_unavailable without raw error text', async () => {
    const marker = 'must-not-echo-reader-error';
    const reader: ActualExecutionModeContextReader = {
      read: vi.fn(async () => {
        throw new Error(marker);
      }),
    };
    const result = await new ProjectExecutionModeTransitionContextUseCase(reader).conduct(input());

    expect(result).toEqual(blocked('source_unavailable'));
    expect(JSON.stringify(result)).not.toContain(marker);
  });

  it.each([
    [
      'session_reference_mismatch',
      (value: ReturnType<typeof attestedSource>) => {
        value.sessionRef = ref('session:projection.other');
      },
    ],
    [
      'execution_context_binding_mismatch',
      (value: ReturnType<typeof attestedSource>) => {
        value.executionContext.envelopeDecisionRef = ref('decision:envelope.other');
      },
    ],
    [
      'checkpoint_binding_mismatch',
      (value: ReturnType<typeof attestedSource>) => {
        value.checkpoint.executionContextRef = ref('context:execution.other');
      },
    ],
    [
      'checkpoint_not_accepted',
      (value: ReturnType<typeof attestedSource>) => {
        value.checkpoint.acceptance = 'rejected';
      },
    ],
    [
      'checkpoint_not_safe',
      (value: ReturnType<typeof attestedSource>) => {
        value.checkpoint.safety = 'unsafe';
      },
    ],
    [
      'session_revision_stale',
      (value: ReturnType<typeof attestedSource>) => {
        value.canonicalSessionRevision = 6;
      },
    ],
    [
      'projection_revision_stale',
      (value: ReturnType<typeof attestedSource>) => {
        value.canonicalProjectionRevision = 10;
      },
    ],
    [
      'projection_not_fresh',
      (value: ReturnType<typeof attestedSource>) => {
        value.projectionFreshness = 'stale';
      },
    ],
  ] as const)('blocks %s with no effects', async (code, mutate) => {
    const source = attestedSource();
    mutate(source);

    expect(await project(input(), source)).toEqual(blocked(code));
  });

  it('distinguishes a candidate that was not resolved against the attested checkpoint', async () => {
    const material = input();
    Reflect.set(
      material.candidateEnvelope,
      'resolutionCheckpointRef',
      ref('lifecycle:checkpoint.older'),
    );

    expect(await project(material, attestedSource())).toEqual(
      blocked('candidate_envelope_not_fresh'),
    );
  });

  it('rejects extra keys, accessors, custom prototypes, sparse arrays, and hostile proxies', async () => {
    const accessor = input() as ProjectExecutionModeTransitionContextInput & {
      hostile?: unknown;
    };
    let getterCalls = 0;
    Object.defineProperty(accessor, 'hostile', {
      enumerable: true,
      get: () => {
        getterCalls += 1;
        return 'must-not-run';
      },
    });
    const customPrototype = Object.assign(Object.create({ inherited: true }), input());
    const sparse = input();
    Reflect.set(sparse, 'evidenceRefs', new Array(1));
    const proxy = new Proxy(input(), {
      ownKeys: () => {
        throw new Error('must-not-echo-proxy-trap');
      },
    });

    for (const hostile of [accessor, customPrototype, sparse, proxy]) {
      expect(
        await new ProjectExecutionModeTransitionContextUseCase(
          readerReturning(attestedSource()),
        ).conduct(hostile),
      ).toEqual(blocked('material_invalid'));
    }
    expect(getterCalls).toBe(0);
  });

  it('rejects secret-shaped refs without echoing their value', async () => {
    const secret = 'session:api-key-must-not-echo';
    const material = input();
    Reflect.set(material, 'sessionRef', secret);
    const result = await new ProjectExecutionModeTransitionContextUseCase(
      readerReturning(attestedSource()),
    ).conduct(material);

    expect(result).toEqual(blocked('material_invalid'));
    expect(JSON.stringify(result)).not.toContain(secret);
  });

  it('normalizes malformed source structures to material_invalid without invoking accessors', async () => {
    let getterCalls = 0;
    const source = attestedSource();
    Object.defineProperty(source.checkpoint, 'acceptance', {
      enumerable: true,
      get: () => {
        getterCalls += 1;
        return 'accepted';
      },
    });

    expect(await project(input(), source)).toEqual(blocked('material_invalid'));
    expect(getterCalls).toBe(0);
  });
});

function input(): ProjectExecutionModeTransitionContextInput {
  return {
    sessionRef: ref('session:projection.runtime'),
    currentEnvelope: {
      envelopeDecisionRef: ref('decision:envelope.current'),
      sessionRef: ref('session:projection.runtime'),
      outcome: 'effective',
      selectedMode: 'single_task',
      requiredActionRefs: [],
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    },
    candidateEnvelope: {
      envelopeDecisionRef: ref('decision:envelope.candidate'),
      sessionRef: ref('session:projection.runtime'),
      resolutionCheckpointRef: ref('lifecycle:checkpoint.accepted'),
      resolutionSessionRevision: 7,
      resolutionProjectionRevision: 11,
      outcome: 'effective',
      selectedMode: 'loop',
      requiredActionRefs: [],
      authorityEffect: 'none',
      runtimeEffect: 'none',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    },
    expectedSessionRevision: 7,
    expectedProjectionRevision: 11,
    evidenceRefs: [ref('evidence:projection.input')],
  };
}

function attestedSource() {
  return {
    status: 'attested' as const,
    sessionRef: ref('session:projection.runtime'),
    canonicalSessionRevision: 7,
    canonicalProjectionRevision: 11,
    projectionFreshness: 'fresh' as 'fresh' | 'stale',
    executionContext: {
      executionContextRef: ref('context:execution.current'),
      sessionRef: ref('session:projection.runtime'),
      envelopeDecisionRef: ref('decision:envelope.current'),
      currentMode: 'single_task' as const,
    },
    checkpoint: {
      checkpointRef: ref('lifecycle:checkpoint.accepted'),
      checkpointKind: 'validation' as const,
      acceptance: 'accepted' as 'accepted' | 'rejected',
      safety: 'safe' as 'safe' | 'unsafe',
      sessionRef: ref('session:projection.runtime'),
      executionContextRef: ref('context:execution.current'),
      sessionRevision: 7,
      projectionRevision: 11,
      evidenceRefs: [ref('evidence:checkpoint.accepted')],
    },
    evidenceRefs: [ref('evidence:projection.source')],
  };
}

function readerReturning(
  result: ActualExecutionModeContextReadResult,
): ActualExecutionModeContextReader & { readonly read: ReturnType<typeof vi.fn> } {
  return { read: vi.fn(async () => result) };
}

async function project(
  material: ProjectExecutionModeTransitionContextInput,
  source: ActualExecutionModeContextReadResult,
): Promise<ProjectedExecutionModeTransitionContext> {
  return new ProjectExecutionModeTransitionContextUseCase(readerReturning(source)).conduct(
    material,
  );
}

function blocked(code: string) {
  return {
    outcome: 'blocked',
    code,
    requiredActionRefs: [`decision:transition_context.${code}`],
    evidenceRefs: [`evidence:transition_context.${code}`],
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  };
}

function ref(value: string) {
  return runtimeOpaqueReferenceFrom(value);
}

function expectDeeplyFrozen(value: unknown): void {
  if (typeof value !== 'object' || value === null) return;
  expect(Object.isFrozen(value)).toBe(true);
  for (const nested of Object.values(value)) expectDeeplyFrozen(nested);
}
