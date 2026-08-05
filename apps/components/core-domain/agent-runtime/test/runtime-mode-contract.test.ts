import { describe, expect, it } from 'vitest';
import { DeriveRuntimeExecutionProfileUseCase } from '../application/derive-runtime-execution-profile.js';
import { EvaluateRuntimeModeTransitionUseCase } from '../application/evaluate-runtime-mode-transition.js';
import {
  type HarnessExecutionMode,
  normalizeRuntimeWorkstreamCapability,
  type RuntimeCapabilityDecisionSnapshot,
  RUNTIME_MODE_POLICY_VERSION,
  RuntimeModeContractError,
  type RuntimeModeTransitionInput,
} from '../domain/execution-mode/index.js';

const derive = new DeriveRuntimeExecutionProfileUseCase();
const transition = new EvaluateRuntimeModeTransitionUseCase();

describe('runtime mode profile derivation', () => {
  it.each([
    ['communication', 'small', 'low', 'direct', 'none', 0, 0, 0],
    ['single_task', 'default', 'medium', 'single', 'optional', 0, 1, 0],
    ['loop', 'default', 'medium', 'loop', 'optional', 1, 2, 4],
    ['deep_loop', 'strong', 'high', 'orchestrated_loop', 'optional', 4, 3, 6],
  ] as const)(
    'derives the inactive %s profile with bounded zero-grant policy',
    (
      mode,
      modelTier,
      reasoningEffort,
      workflow,
      workspaceRequirement,
      workerBudget,
      retryBudget,
      loopBudget,
    ) => {
      const envelope = derive.conduct({
        mode,
        capabilityRequests: [modelCapability(`capability:${mode}`)],
      });

      expect(envelope).toMatchObject({
        execution: {
          policyVersion: RUNTIME_MODE_POLICY_VERSION,
          mode,
          modelTier,
          reasoningEffort,
          workflow,
          workspaceRequirement,
          budget: {
            workerBudget,
            retryBudget,
            loopBudget,
          },
          zeroGrant: true,
          hardSafety: 'preserved',
          finalEdgeEnforcement: 'required',
        },
        enforcementPosture: 'enforced',
        workspace: { status: 'not_requested' },
        capabilityDecision: {
          decision: 'allow',
          allowedCapabilityIds: ['model.generate'],
          zeroGrant: true,
        },
        zeroGrant: true,
        hardSafety: 'preserved',
        finalEdgeEnforcement: 'required',
      });
    },
  );

  it.each(['communication', 'single_task', 'loop', 'deep_loop'] as const)(
    'keeps posture orthogonal for %s',
    mode => {
      const enforced = derive.conduct({
        mode,
        enforcementPosture: 'enforced',
        capabilityRequests: [modelCapability('capability:model')],
      });
      const developmentOpen = derive.conduct({
        mode,
        enforcementPosture: 'development_open',
        capabilityRequests: [modelCapability('capability:model')],
      });

      expect(developmentOpen.execution).toEqual(enforced.execution);
      expect(developmentOpen.capabilityDecision).toEqual(enforced.capabilityDecision);
      expect(developmentOpen.enforcementPosture).toBe('development_open');
      expect(developmentOpen.hardSafety).toBe('preserved');
      expect(developmentOpen.finalEdgeEnforcement).toBe('required');
    },
  );

  it('enforces mode-specific workstream composition without selecting topology', () => {
    expect(() =>
      derive.conduct({
        mode: 'communication',
        workstreams: ['design'],
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'workstream_not_allowed_for_mode',
        wouldBlock: true,
      }),
    );
    expect(() =>
      derive.conduct({
        mode: 'single_task',
        workstreams: ['frontend_implementation', 'backend_implementation'],
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'workstream_count_exceeded',
      }),
    );

    const loop = derive.conduct({
      mode: 'loop',
      workstreams: ['planning', 'frontend_implementation', 'review'],
    });
    const deepLoop = derive.conduct({
      mode: 'deep_loop',
      workstreams: ['design', 'frontend_implementation', 'backend_implementation', 'review'],
    });

    expect(loop.workstreams).toEqual(['planning', 'frontend_implementation', 'review']);
    expect(loop.execution.workflow).toBe('loop');
    expect(deepLoop.workstreams).toEqual([
      'design',
      'frontend_implementation',
      'backend_implementation',
      'review',
    ]);
    expect(deepLoop.execution.workflow).toBe('orchestrated_loop');
  });

  it.each([
    ['develop', 'implementation'],
    ['development', 'implementation'],
    ['developer', 'implementation'],
    ['front', 'frontend_implementation'],
    ['frontend', 'frontend_implementation'],
    ['back', 'backend_implementation'],
    ['backend', 'backend_implementation'],
    ['ui', 'design'],
  ] as const)('normalizes legacy %s to one zero-grant %s workstream', (alias, canonical) => {
    expect(normalizeRuntimeWorkstreamCapability(alias, 'legacy_capability_field')).toEqual({
      source: 'legacy_capability_field',
      policyVersion: RUNTIME_MODE_POLICY_VERSION,
      classification: 'legacy_alias',
      canonicalWorkstream: canonical,
      deprecated: true,
      zeroGrant: true,
    });
  });

  it('keeps canonical and unrecognized labels distinct from deprecated aliases', () => {
    expect(
      normalizeRuntimeWorkstreamCapability('implementation', 'legacy_capability_field'),
    ).toMatchObject({
      classification: 'canonical',
      canonicalWorkstream: 'implementation',
      deprecated: false,
      zeroGrant: true,
    });
    expect(
      normalizeRuntimeWorkstreamCapability('workspace_edit_plan', 'legacy_capability_field'),
    ).toEqual({
      source: 'legacy_capability_field',
      policyVersion: RUNTIME_MODE_POLICY_VERSION,
      classification: 'unrecognized',
      deprecated: false,
      zeroGrant: true,
    });
  });

  it('degrades workspace capabilities without authority and preserves the final stop edge', () => {
    const envelope = derive.conduct({
      mode: 'single_task',
      workstreams: ['implementation'],
      workspace: { status: 'unavailable' },
      capabilityRequests: [
        modelCapability('capability:model'),
        {
          capabilityId: 'workspace.write',
          requirement: 'required',
          evidenceRefs: ['capability:workspace-write'],
        },
      ],
    });

    expect(envelope.capabilityDecision).toEqual({
      decision: 'allow_degraded',
      allowedCapabilityIds: ['model.generate'],
      degradedCapabilityIds: ['workspace.write'],
      deniedCapabilityIds: [],
      requiredActions: ['workspace_write_authority_required'],
      stopCondition: 'before_workspace_write',
      zeroGrant: true,
    });
    expect(envelope.finalEdgeEnforcement).toBe('required');
  });

  it('records authorized workspace capability without turning the mode profile into authority', () => {
    const envelope = derive.conduct({
      mode: 'single_task',
      workstreams: ['implementation'],
      workspace: {
        status: 'write_authorized',
        root: '/workspace/project',
        authorityRef: 'authority:opaque-1',
      },
      capabilityRequests: [
        {
          capabilityId: 'workspace.write',
          requirement: 'required',
          evidenceRefs: ['capability:workspace-write'],
        },
      ],
    });

    expect(envelope.capabilityDecision).toMatchObject({
      decision: 'allow',
      allowedCapabilityIds: ['workspace.write'],
      zeroGrant: true,
    });
    expect(envelope.execution.zeroGrant).toBe(true);
    expect(envelope.finalEdgeEnforcement).toBe('required');
  });

  it('blocks destructive capability independently of development posture', () => {
    for (const enforcementPosture of ['enforced', 'development_open'] as const) {
      const envelope = derive.conduct({
        mode: 'deep_loop',
        enforcementPosture,
        capabilityRequests: [
          {
            capabilityId: 'external.destructive',
            requirement: 'required',
            evidenceRefs: ['capability:external-destructive'],
          },
        ],
      });

      expect(envelope.capabilityDecision).toEqual({
        decision: 'block',
        allowedCapabilityIds: [],
        degradedCapabilityIds: [],
        deniedCapabilityIds: ['external.destructive'],
        requiredActions: ['owner_approval_required'],
        stopCondition: 'before_external_edge',
        zeroGrant: true,
      });
      expect(envelope.hardSafety).toBe('preserved');
    }
  });

  it('fails closed for capability/workspace inconsistency and unsupported workers', () => {
    expect(() =>
      derive.conduct({
        mode: 'single_task',
        capabilityRequests: [
          {
            capabilityId: 'workspace.read',
            requirement: 'required',
            evidenceRefs: ['capability:workspace-read'],
          },
        ],
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'workspace_material_invalid',
        wouldBlock: true,
      }),
    );
    expect(() =>
      derive.conduct({
        mode: 'single_task',
        capabilityRequests: [
          {
            capabilityId: 'agent.worker.dispatch',
            requirement: 'required',
            evidenceRefs: ['capability:worker'],
          },
        ],
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'capability_not_supported_by_mode',
        wouldBlock: true,
      }),
    );
    expect(() =>
      derive.conduct({
        mode: 'communication',
        workspace: { status: 'unavailable' },
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'workspace_material_invalid',
      }),
    );
  });

  it('allows budget narrowing, rejects widening, and deeply freezes the envelope', () => {
    const first = derive.conduct({
      mode: 'deep_loop',
      workstreams: ['planning', 'review'],
      capabilityRequests: [modelCapability('capability:model')],
      budgetNarrowing: {
        contextTokenBudget: 48_000,
        costBudget: 10,
        workerBudget: 2,
        retryBudget: 1,
        loopBudget: 3,
        parallelismBudget: 2,
      },
    });
    expect(first.execution.budget).toEqual({
      contextTokenBudget: 48_000,
      costBudget: 10,
      workerBudget: 2,
      retryBudget: 1,
      loopBudget: 3,
      parallelismBudget: 2,
    });

    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.execution)).toBe(true);
    expect(Object.isFrozen(first.execution.capabilityRequests)).toBe(true);
    expect(Object.isFrozen(first.execution.capabilityRequests[0])).toBe(true);
    expect(Object.isFrozen(first.execution.capabilityRequests[0]!.evidenceRefs)).toBe(true);
    expect(Object.isFrozen(first.execution.budget)).toBe(true);
    expect(Object.isFrozen(first.workstreams)).toBe(true);
    expect(Object.isFrozen(first.workspace)).toBe(true);
    expect(Object.isFrozen(first.capabilityDecision)).toBe(true);
    expect(Object.isFrozen(first.capabilityDecision.allowedCapabilityIds)).toBe(true);
    expect(Object.isFrozen(first.capabilityDecision.requiredActions)).toBe(true);

    expect(() => (first.workstreams as string[]).push('source-mutation')).toThrow(TypeError);
    expect(() =>
      (first.execution.capabilityRequests[0]!.evidenceRefs as string[]).push('source-mutation'),
    ).toThrow(TypeError);
    expect(() => {
      (first.execution.budget as { workerBudget: number }).workerBudget = 99;
    }).toThrow(TypeError);
    expect(() => {
      (first.execution as { mode: string }).mode = 'communication';
    }).toThrow(TypeError);
    expect(() =>
      (first.capabilityDecision.allowedCapabilityIds as string[]).push('workspace.write'),
    ).toThrow(TypeError);

    expect(() =>
      derive.conduct({
        mode: 'communication',
        budgetNarrowing: { workerBudget: 1 },
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'budget_widening_denied',
      }),
    );
    expect(() =>
      derive.conduct({
        mode: 'deep_loop',
        budgetNarrowing: {
          workerBudget: 1,
          parallelismBudget: 4,
        },
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'budget_material_invalid',
      }),
    );
  });

  it('rejects malformed or stale contract material', () => {
    for (const input of [
      { mode: 'unknown' },
      { mode: 'loop', policyVersion: 'runtime-mode-policy-v0' },
      { mode: 'loop', workstreams: ['front'] },
      { mode: 'loop', enforcementPosture: 'open' },
      { mode: 'loop', capabilityRequests: [{ capabilityId: 'model.generate' }] },
      {
        mode: 'loop',
        capabilityRequests: [
          {
            capabilityId: 'model.generate',
            requirement: 'required',
            evidenceRefs: [],
          },
        ],
      },
    ]) {
      expect(() => derive.conduct(input)).toThrow(RuntimeModeContractError);
    }
  });

  it('rejects an empty capability evidence set with a fail-closed reason', () => {
    expect(() =>
      derive.conduct({
        mode: 'loop',
        capabilityRequests: [
          {
            capabilityId: 'model.generate',
            requirement: 'required',
            evidenceRefs: [],
          },
        ],
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'capability_material_invalid',
        wouldBlock: true,
      }),
    );
  });
});

describe('runtime mode transition evaluation', () => {
  it('evaluates every prior/requested mode pair under fresh bounded evidence', () => {
    const modes: readonly HarnessExecutionMode[] = [
      'communication',
      'single_task',
      'loop',
      'deep_loop',
    ];
    for (const priorMode of modes) {
      for (const requestedMode of modes) {
        const decision = transition.conduct(transitionInput(priorMode, requestedMode));
        expect(decision).toMatchObject({
          priorMode,
          requestedMode,
          effectiveMode: requestedMode,
          decision: 'allow',
          policyVersion: RUNTIME_MODE_POLICY_VERSION,
          sessionState: 'active',
          zeroGrant: true,
          hardSafety: 'preserved',
          finalEdgeEnforcement: 'required',
        });
      }
    }
  });

  it('deeply freezes transition evidence, checks, budget, and capability decisions', () => {
    const decision = transition.conduct(transitionInput('loop', 'deep_loop'));

    expect(Object.isFrozen(decision)).toBe(true);
    expect(Object.isFrozen(decision.capabilityDecision)).toBe(true);
    expect(Object.isFrozen(decision.capabilityDecision.allowedCapabilityIds)).toBe(true);
    expect(Object.isFrozen(decision.capabilityDecision.requiredActions)).toBe(true);
    expect(Object.isFrozen(decision.budget)).toBe(true);
    expect(Object.isFrozen(decision.checks)).toBe(true);
    expect(Object.isFrozen(decision.evidenceRefs)).toBe(true);
    expect(() => (decision.evidenceRefs as string[]).push('mutation')).toThrow(TypeError);
    expect(() => {
      (decision.budget as { workerBudget: number }).workerBudget = 99;
    }).toThrow(TypeError);
    expect(() => {
      (decision.checks as { contextReevaluated: boolean }).contextReevaluated = false;
    }).toThrow(TypeError);
    expect(() =>
      (decision.capabilityDecision.allowedCapabilityIds as string[]).push('workspace.write'),
    ).toThrow(TypeError);
  });

  it.each(['cancelled', 'expired', 'closed'] as const)(
    'blocks a %s session without changing its effective mode',
    sessionState => {
      const input = transitionInput('loop', 'deep_loop');
      const decision = transition.conduct({ ...input, sessionState });

      expect(decision).toMatchObject({
        decision: 'block',
        effectiveMode: 'loop',
        stopReason: 'session_not_active',
        finalEdgeEnforcement: 'required',
      });
    },
  );

  it('blocks automatic communication elevation when privileged capability is present', () => {
    const target = derive.conduct({
      mode: 'single_task',
      workspace: {
        status: 'read_authorized',
        root: '/workspace/project',
        authorityRef: 'authority:opaque-2',
      },
      capabilityRequests: [
        {
          capabilityId: 'workspace.read',
          requirement: 'required',
          evidenceRefs: ['capability:workspace-read'],
        },
      ],
    });
    const input = transitionInput('communication', 'single_task');
    const decision = transition.conduct({
      ...input,
      reason: 'automatic_unprivileged',
      capabilityRequests: target.execution.capabilityRequests,
      workspace: target.workspace,
      capabilityDecision: target.capabilityDecision,
    });

    expect(decision).toMatchObject({
      decision: 'block',
      effectiveMode: 'communication',
      stopReason: 'automatic_transition_requests_privileged_capability',
    });
  });

  it('requires complete reevaluation before entering a loop', () => {
    const input = transitionInput('single_task', 'loop');
    const decision = transition.conduct({
      ...input,
      checks: {
        ...(input.checks as object),
        contextReevaluated: false,
      },
    });

    expect(decision).toMatchObject({
      decision: 'block',
      effectiveMode: 'single_task',
      stopReason: 'loop_transition_requires_reevaluation',
    });
  });

  it('requires explicit deep-loop reason and a fresh worker/cost budget', () => {
    const input = transitionInput('loop', 'deep_loop');
    const missingReason = transition.conduct({
      ...input,
      reason: 'trusted_session_request',
    });
    const staleBudget = transition.conduct({
      ...input,
      checks: {
        ...(input.checks as object),
        freshWorkerCostBudget: false,
      },
    });

    expect(missingReason.stopReason).toBe('deep_loop_transition_requires_explicit_reason');
    expect(staleBudget.stopReason).toBe('deep_loop_transition_requires_fresh_worker_cost_budget');
  });

  it('blocks a transition whose capability decision is blocked', () => {
    const blocked = derive.conduct({
      mode: 'deep_loop',
      capabilityRequests: [
        {
          capabilityId: 'external.destructive',
          requirement: 'required',
          evidenceRefs: ['capability:destructive'],
        },
      ],
    });
    const input = transitionInput('loop', 'deep_loop');
    const decision = transition.conduct({
      ...input,
      capabilityRequests: blocked.execution.capabilityRequests,
      workspace: blocked.workspace,
      capabilityDecision: blocked.capabilityDecision,
    });

    expect(decision).toMatchObject({
      decision: 'block',
      effectiveMode: 'loop',
      stopReason: 'capability_decision_blocks_transition',
    });
  });

  it('fails closed for malformed, unversioned, or widened transition material', () => {
    const input = transitionInput('loop', 'deep_loop');
    expect(() =>
      transition.conduct({
        ...input,
        evidenceRefs: [],
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'transition_material_invalid',
        wouldBlock: true,
      }),
    );
    expect(() =>
      transition.conduct({
        ...input,
        policyVersion: 'runtime-mode-policy-v0',
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'policy_version_mismatch',
      }),
    );
    expect(() =>
      transition.conduct({
        ...input,
        budget: {
          ...(input.budget as object),
          workerBudget: 99,
        },
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'budget_widening_denied',
      }),
    );
  });

  it('rejects duplicate and cross-bucket capability membership', () => {
    const input = transitionInput('loop', 'deep_loop');
    const canonical = input.capabilityDecision as RuntimeCapabilityDecisionSnapshot;
    for (const capabilityDecision of [
      {
        ...canonical,
        allowedCapabilityIds: ['model.generate', 'model.generate'],
      },
      {
        ...canonical,
        degradedCapabilityIds: ['model.generate'],
      },
      {
        ...canonical,
        deniedCapabilityIds: ['model.generate'],
      },
    ]) {
      expect(() => transition.conduct({ ...input, capabilityDecision })).toThrowError(
        expect.objectContaining({
          reason: 'transition_material_invalid',
          wouldBlock: true,
        }),
      );
    }
  });

  it.each([
    {
      decision: 'allow',
      allowedCapabilityIds: [],
      degradedCapabilityIds: ['model.generate'],
      deniedCapabilityIds: [],
      requiredActions: [],
      zeroGrant: true,
    },
    {
      decision: 'allow_degraded',
      allowedCapabilityIds: ['model.generate'],
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: [],
      zeroGrant: true,
    },
    {
      decision: 'allow',
      allowedCapabilityIds: [],
      degradedCapabilityIds: [],
      deniedCapabilityIds: ['model.generate'],
      requiredActions: [],
      zeroGrant: true,
    },
    {
      decision: 'require_approval',
      allowedCapabilityIds: ['model.generate'],
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: [],
      zeroGrant: true,
    },
    {
      decision: 'block',
      allowedCapabilityIds: ['model.generate'],
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: [],
      zeroGrant: true,
    },
    {
      decision: 'allow',
      allowedCapabilityIds: ['model.generate'],
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: ['owner_approval_required'],
      zeroGrant: true,
    },
    {
      decision: 'allow',
      allowedCapabilityIds: ['model.generate'],
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: [],
      stopCondition: 'before_external_edge',
      zeroGrant: true,
    },
  ] as const)(
    'rejects a decision that disagrees with canonical owner semantics',
    capabilityDecision => {
      const input = transitionInput('loop', 'deep_loop');
      expect(() => transition.conduct({ ...input, capabilityDecision })).toThrowError(
        expect.objectContaining({
          reason: 'transition_material_invalid',
          wouldBlock: true,
        }),
      );
    },
  );

  it.each(['allowedCapabilityIds', 'degradedCapabilityIds'] as const)(
    'rejects destructive capability forged into %s',
    bucket => {
      const target = derive.conduct({
        mode: 'deep_loop',
        capabilityRequests: [
          {
            capabilityId: 'external.destructive',
            requirement: 'required',
            evidenceRefs: ['capability:destructive'],
          },
        ],
      });
      const input = transitionInput('loop', 'deep_loop');
      const capabilityDecision = {
        decision: bucket === 'allowedCapabilityIds' ? 'allow' : 'allow_degraded',
        allowedCapabilityIds: bucket === 'allowedCapabilityIds' ? ['external.destructive'] : [],
        degradedCapabilityIds: bucket === 'degradedCapabilityIds' ? ['external.destructive'] : [],
        deniedCapabilityIds: [],
        requiredActions: [],
        zeroGrant: true,
      };

      expect(() =>
        transition.conduct({
          ...input,
          capabilityRequests: target.execution.capabilityRequests,
          workspace: target.workspace,
          capabilityDecision,
        }),
      ).toThrowError(
        expect.objectContaining({
          reason: 'transition_material_invalid',
          wouldBlock: true,
        }),
      );
    },
  );

  it.each([
    ['workspace.read', 'workspace_read_authority_required', 'before_workspace_read'],
    ['workspace.write', 'workspace_write_authority_required', 'before_workspace_write'],
  ] as const)(
    'rejects %s degradation without its canonical action or %s stop edge',
    (capabilityId, requiredAction, stopCondition) => {
      const target = derive.conduct({
        mode: 'single_task',
        workspace: { status: 'unavailable' },
        capabilityRequests: [
          {
            capabilityId,
            requirement: 'required',
            evidenceRefs: [`capability:${capabilityId}`],
          },
        ],
      });
      const input = transitionInput('communication', 'single_task');
      const withoutStop = {
        decision: target.capabilityDecision.decision,
        allowedCapabilityIds: target.capabilityDecision.allowedCapabilityIds,
        degradedCapabilityIds: target.capabilityDecision.degradedCapabilityIds,
        deniedCapabilityIds: target.capabilityDecision.deniedCapabilityIds,
        requiredActions: target.capabilityDecision.requiredActions,
        zeroGrant: true as const,
      };
      const withoutAction = {
        ...target.capabilityDecision,
        requiredActions: [],
      };

      expect(target.capabilityDecision).toMatchObject({
        requiredActions: [requiredAction],
        stopCondition,
      });
      for (const capabilityDecision of [withoutStop, withoutAction]) {
        expect(() =>
          transition.conduct({
            ...input,
            capabilityRequests: target.execution.capabilityRequests,
            workspace: target.workspace,
            capabilityDecision,
          }),
        ).toThrowError(
          expect.objectContaining({
            reason: 'transition_material_invalid',
            wouldBlock: true,
          }),
        );
      }
    },
  );

  it('rejects a capability unsupported by the target mode even when forged as allowed', () => {
    const input = transitionInput('communication', 'single_task');
    expect(() =>
      transition.conduct({
        ...input,
        capabilityRequests: [
          {
            capabilityId: 'agent.worker.dispatch',
            requirement: 'required',
            evidenceRefs: ['capability:worker'],
          },
        ],
        workspace: { status: 'not_requested' },
        capabilityDecision: {
          decision: 'allow',
          allowedCapabilityIds: ['agent.worker.dispatch'],
          degradedCapabilityIds: [],
          deniedCapabilityIds: [],
          requiredActions: [],
          zeroGrant: true,
        },
      }),
    ).toThrowError(
      expect.objectContaining({
        reason: 'capability_not_supported_by_mode',
        wouldBlock: true,
      }),
    );
  });

  it('rejects privileged workspace and agent bucket changes against canonical material', () => {
    const workspaceTarget = derive.conduct({
      mode: 'single_task',
      workspace: {
        status: 'read_authorized',
        root: '/workspace/project',
        authorityRef: 'authority:opaque-3',
      },
      capabilityRequests: [
        {
          capabilityId: 'workspace.read',
          requirement: 'required',
          evidenceRefs: ['capability:workspace-read'],
        },
      ],
    });
    const workerTarget = derive.conduct({
      mode: 'deep_loop',
      capabilityRequests: [
        {
          capabilityId: 'agent.worker.dispatch',
          requirement: 'required',
          evidenceRefs: ['capability:worker'],
        },
      ],
    });

    for (const [priorMode, target] of [
      ['communication', workspaceTarget],
      ['loop', workerTarget],
    ] as const) {
      const input = transitionInput(priorMode, target.execution.mode);
      expect(() =>
        transition.conduct({
          ...input,
          capabilityRequests: target.execution.capabilityRequests,
          workspace: target.workspace,
          capabilityDecision: {
            ...target.capabilityDecision,
            allowedCapabilityIds: [],
            degradedCapabilityIds: [...target.capabilityDecision.allowedCapabilityIds],
          },
        }),
      ).toThrowError(
        expect.objectContaining({
          reason: 'transition_material_invalid',
          wouldBlock: true,
        }),
      );
    }
  });
});

function modelCapability(evidenceRef: string) {
  return {
    capabilityId: 'model.generate' as const,
    requirement: 'required' as const,
    evidenceRefs: [evidenceRef],
  };
}

function transitionInput(
  priorMode: HarnessExecutionMode,
  requestedMode: HarnessExecutionMode,
): RuntimeModeTransitionInput {
  const target = derive.conduct({
    mode: requestedMode,
    capabilityRequests: [modelCapability(`capability:${requestedMode}`)],
  });
  return {
    priorMode,
    requestedMode,
    reason:
      requestedMode === 'deep_loop'
        ? 'deep_loop_required'
        : requestedMode === 'loop'
          ? 'loop_execution_required'
          : 'explicit_user_request',
    policyVersion: RUNTIME_MODE_POLICY_VERSION,
    sessionState: 'active',
    capabilityRequests: target.execution.capabilityRequests,
    workspace: target.workspace,
    capabilityDecision: target.capabilityDecision,
    budget: target.execution.budget,
    checks: {
      contextReevaluated: true,
      capabilityReevaluated: true,
      budgetReevaluated: true,
      cancellationChecked: true,
      freshWorkerCostBudget: true,
    },
    evidenceRefs: [`transition:${priorMode}:${requestedMode}`],
  };
}
