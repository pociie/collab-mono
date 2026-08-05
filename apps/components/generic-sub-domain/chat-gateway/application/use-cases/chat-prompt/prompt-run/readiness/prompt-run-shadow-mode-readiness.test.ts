import { describe, expect, it, vi } from 'vitest';
import type {
  DeriveRuntimeExecutionProfileInput,
  DerivedRuntimeExecutionProfile,
  HarnessExecutionMode,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunShadowModeObservation } from '../../../../ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type {
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModeFreshDerivationMaterial,
  PromptRunShadowModeFreshDerivationReceipt,
  PromptRunShadowModePreparedSuccessorGeneration,
  PromptRunShadowModePreparedSuccessorReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import {
  PromptRunShadowModeContinuationReadiness,
  PromptRunShadowModeReadiness,
} from './prompt-run-shadow-mode-readiness.js';

type InvalidSafetyMarker =
  | 'zeroGrant'
  | 'hardSafety'
  | 'finalEdgeEnforcement'
  | 'execution.zeroGrant'
  | 'execution.hardSafety'
  | 'execution.finalEdgeEnforcement'
  | 'capabilityDecision.zeroGrant';

function legacy(routeKind = 'model_response') {
  return {
    routeKind,
    topology: 'direct',
    modelTier: 'small',
    selectedAgentRoles: [],
    workspaceLookupPerformed: true,
  } as const;
}

function continuationCorrelation(
  successorTaskRefId?: string,
): PromptRunShadowModeContinuationCorrelation {
  return Object.freeze({
    originalRequestRefId: 'req-original',
    successorRequestRefId: 'req-successor',
    ...(successorTaskRefId === undefined ? {} : { successorTaskRefId }),
    claimedPrincipal: Object.freeze({
      connectionId: 'connection-one',
      claimedTeamId: 'team-one',
      claimedUserId: 'user-one',
    }),
    coordinationId: 'coordination-one',
    originalOrchestratorRunId: 'orchestrator-one',
    subAgentRunId: 'sub-agent-one',
  });
}

function dependencies(
  input: {
    readonly purpose?: 'communication' | 'task' | 'loop' | 'workflow_control';
    readonly confidence?: number;
    readonly workstreams?: readonly {
      readonly workstream: 'implementation' | 'frontend_implementation';
      readonly evidenceRefs: readonly string[];
    }[];
    readonly capabilities?: readonly {
      readonly capabilityId: 'workspace.read';
      readonly requirement: 'required';
      readonly evidenceRefs: readonly string[];
    }[];
    readonly deriveThrows?: boolean;
    readonly forgedMarker?: InvalidSafetyMarker;
    readonly missingMarker?: InvalidSafetyMarker;
    readonly policyVersion?: string;
    readonly preparedCorrelation?: PromptRunShadowModeContinuationCorrelation;
    readonly trusted?: {
      readonly mode: 'communication' | 'single_task' | 'loop' | 'deep_loop';
      readonly source: 'trusted_request' | 'trusted_session_default';
      readonly evidenceRefs: readonly string[];
    };
    readonly invalidNested?:
      | 'decision-extra'
      | 'decision-overlap'
      | 'budget-extra'
      | 'duplicate-evidence';
  } = {},
) {
  const records: PromptRunShadowModeObservation[] = [];
  const issuedSeeds: PromptRunShadowModeBindingSeed[] = [];
  const seedReceipt = Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt;
  const freshReceipt = Object.freeze({}) as PromptRunShadowModeFreshDerivationReceipt;
  const preparedReceipt = Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt;
  const generation = Object.freeze({}) as PromptRunShadowModePreparedSuccessorGeneration;
  const correlation = input.preparedCorrelation ?? continuationCorrelation('task-one');
  const freshMaterials: PromptRunShadowModeFreshDerivationMaterial[] = [];
  const derive = vi.fn((material: DeriveRuntimeExecutionProfileInput) => {
    if (input.deriveThrows) throw new Error('unavailable');
    return fakeDerivedProfile(
      material,
      input.forgedMarker,
      input.missingMarker,
      input.policyVersion,
      input.invalidNested,
    );
  });
  return {
    records,
    derive,
    issuedSeeds,
    seedReceipt,
    freshReceipt,
    preparedReceipt,
    generation,
    correlation,
    freshMaterials,
    value: {
      decideConversationPurpose: {
        conduct: vi.fn(command =>
          Object.freeze({
            purpose: input.purpose ?? 'communication',
            confidence: input.confidence ?? 0.9,
            evidence: Object.freeze(['purpose:test']),
            requestRefId: command.requestRefId,
            taskRefId: command.taskRefId,
          }),
        ),
      },
      deriveRuntimeExecutionProfile: { conduct: derive },
      trustedModeReader: { read: vi.fn(() => input.trusted) },
      workstreamReader: { read: vi.fn(() => input.workstreams ?? []) },
      capabilityReader: { read: vi.fn(() => input.capabilities ?? []) },
      postureReader: { read: vi.fn(() => 'enforced' as const) },
      recorder: { record: vi.fn(record => records.push(record)) },
      seedIssuer: {
        issue: vi.fn(seed => {
          issuedSeeds.push(seed);
          return seedReceipt;
        }),
      },
      preparedSuccessorClaimant: {
        claim: vi.fn((receipt, accept) => {
          if (receipt !== preparedReceipt) throw new Error('prepared receipt invalid');
          return accept({
            generation,
            request: {
              requestRefId: 'req-successor',
              taskRefId: 'task-one',
              teamId: 'team-one',
              userId: 'user-one',
              content: 'follow the plan',
              candidateWorkspacePath: '/private/fresh-root',
            },
            correlation,
          });
        }),
      },
      freshDerivationIssuer: {
        issue: vi.fn(material => {
          freshMaterials.push(material);
          return freshReceipt;
        }),
      },
    },
  };
}

function fakeDerivedProfile(
  material: DeriveRuntimeExecutionProfileInput,
  forgedMarker?: InvalidSafetyMarker,
  missingMarker?: InvalidSafetyMarker,
  policyVersion = 'runtime-mode-policy-v1',
  invalidNested?: 'decision-extra' | 'decision-overlap' | 'budget-extra' | 'duplicate-evidence',
): DerivedRuntimeExecutionProfile {
  const mode = material.mode as HarnessExecutionMode;
  const profile = {
    communication: { workflow: 'direct', modelTier: 'small' },
    single_task: { workflow: 'single', modelTier: 'default' },
    loop: { workflow: 'loop', modelTier: 'default' },
    deep_loop: { workflow: 'orchestrated_loop', modelTier: 'strong' },
  } as const;
  const envelope = {
    execution: {
      policyVersion,
      mode,
      workflow: profile[mode].workflow,
      modelTier: profile[mode].modelTier,
      reasoningEffort: 'low',
      workspaceRequirement: 'none',
      capabilityRequests: material.capabilityRequests ?? [],
      budget: {
        contextTokenBudget: 8_000,
        costBudget: 1,
        workerBudget: 0,
        retryBudget: 0,
        loopBudget: 0,
        parallelismBudget: 1,
      },
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    },
    workstreams: material.workstreams ?? [],
    workspace: material.workspace ?? { status: 'not_requested' },
    enforcementPosture: material.enforcementPosture ?? 'enforced',
    capabilityDecision: {
      decision: 'allow',
      allowedCapabilityIds: (material.capabilityRequests ?? []).map(
        request => request.capabilityId,
      ),
      degradedCapabilityIds: [],
      deniedCapabilityIds: [],
      requiredActions: [],
      zeroGrant: true,
    },
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  } as const;
  if (invalidNested !== undefined) {
    const invalid = structuredClone(envelope) as unknown as Record<string, unknown>;
    const execution = invalid['execution'] as Record<string, unknown>;
    if (invalidNested === 'decision-extra') {
      (invalid['capabilityDecision'] as Record<string, unknown>)['prompt'] = 'forbidden';
    } else if (invalidNested === 'decision-overlap') {
      const decision = invalid['capabilityDecision'] as Record<string, unknown>;
      decision['allowedCapabilityIds'] = ['workspace.read'];
      decision['degradedCapabilityIds'] = ['workspace.read'];
    } else if (invalidNested === 'budget-extra') {
      (execution['budget'] as Record<string, unknown>)['modelBudget'] = 1;
    } else {
      const requests = execution['capabilityRequests'] as Array<Record<string, unknown>>;
      requests[0]!['evidenceRefs'] = ['task:workspace-read', 'task:workspace-read'];
    }
    return invalid as unknown as DerivedRuntimeExecutionProfile;
  }
  const invalidMarker = forgedMarker ?? missingMarker;
  if (invalidMarker === undefined) return envelope as DerivedRuntimeExecutionProfile;
  const invalid = structuredClone(envelope) as unknown as Record<string, unknown>;
  const path = invalidMarker.split('.');
  const key = path.pop();
  let target = invalid;
  for (const segment of path) target = target[segment] as Record<string, unknown>;
  if (missingMarker === undefined) target[key!] = key === 'zeroGrant' ? false : 'forged';
  else delete target[key!];
  return invalid as unknown as DerivedRuntimeExecutionProfile;
}

describe('PromptRunShadowModeReadiness', () => {
  it('derives continuation facts in owner order with factual reason, root, and exact correlation', () => {
    const harness = dependencies({
      purpose: 'loop',
      workstreams: [{ workstream: 'implementation', evidenceRefs: ['task:implementation'] }],
      capabilities: [
        {
          capabilityId: 'workspace.read',
          requirement: 'required',
          evidenceRefs: ['task:workspace-read'],
        },
      ],
    });
    const readiness = new PromptRunShadowModeContinuationReadiness(harness.value);
    const result = readiness.deriveForContinuation(harness.preparedReceipt, harness.correlation);
    expect(result).toEqual({ receipt: harness.freshReceipt, generation: harness.generation });
    expect(Object.isFrozen(result)).toBe(true);
    expect(result?.generation).toBe(harness.generation);
    expect(harness.freshMaterials[0]).toMatchObject({
      reason: 'loop_execution_required',
      workspace: { status: 'present_untrusted', root: '/private/fresh-root' },
      correlation: harness.correlation,
    });
    expect(harness.freshMaterials[0]?.generation).toBe(harness.generation);
    expect(harness.freshMaterials[0]?.correlation).toBe(harness.correlation);
    const ownerOrder = [
      harness.value.decideConversationPurpose.conduct,
      harness.value.trustedModeReader.read,
      harness.value.workstreamReader.read,
      harness.value.capabilityReader.read,
      harness.value.postureReader.read,
      harness.value.deriveRuntimeExecutionProfile.conduct,
      harness.value.freshDerivationIssuer.issue,
    ].map(mock => mock.mock.invocationCallOrder[0]);
    expect(ownerOrder).toEqual([...ownerOrder].sort((left, right) => left! - right!));
    expect(
      readiness.deriveForContinuation(
        Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt,
        harness.correlation,
      ),
    ).toBeUndefined();
    expect(harness.freshMaterials).toHaveLength(1);
  });

  it.each([
    {
      label: 'accepted trusted selection',
      purpose: 'loop' as const,
      confidence: 0.9,
      trusted: {
        mode: 'communication' as const,
        source: 'trusted_request' as const,
        evidenceRefs: ['trusted:request'],
      },
      reason: 'trusted_session_request',
    },
    {
      label: 'confident communication',
      purpose: 'communication' as const,
      confidence: 0.9,
      reason: 'automatic_unprivileged',
    },
    {
      label: 'task',
      purpose: 'task' as const,
      confidence: 0.9,
      reason: 'automatic_unprivileged',
    },
    {
      label: 'workflow control fallback',
      purpose: 'workflow_control' as const,
      confidence: 0.9,
      reason: 'degraded_fallback',
    },
    {
      label: 'low-confidence fallback',
      purpose: 'loop' as const,
      confidence: 0.2,
      reason: 'degraded_fallback',
    },
    {
      label: 'rejected deep-loop candidate',
      purpose: 'communication' as const,
      confidence: 0.9,
      trusted: {
        mode: 'deep_loop' as const,
        source: 'trusted_session_default' as const,
        evidenceRefs: ['trusted:session'],
      },
      reason: 'automatic_unprivileged',
    },
  ])('owns the $label transition reason without an allow catalog', testCase => {
    const harness = dependencies(testCase);
    const readiness = new PromptRunShadowModeContinuationReadiness(harness.value);
    expect(
      readiness.deriveForContinuation(harness.preparedReceipt, harness.correlation)?.receipt,
    ).toBe(harness.freshReceipt);
    expect(harness.freshMaterials[0]?.reason).toBe(testCase.reason);
    expect(harness.freshMaterials[0]?.successorSeed.mode).not.toBe('deep_loop');
  });

  it.each([
    { label: 'throwing Runtime derivation', options: { deriveThrows: true } },
    {
      label: 'malformed Runtime derivation',
      options: { invalidNested: 'decision-extra' as const },
    },
  ])('mints no continuation proof for a $label', testCase => {
    const harness = dependencies(testCase.options);
    const readiness = new PromptRunShadowModeContinuationReadiness(harness.value);
    expect(
      readiness.deriveForContinuation(harness.preparedReceipt, harness.correlation),
    ).toBeUndefined();
    expect(harness.value.freshDerivationIssuer.issue).not.toHaveBeenCalled();
  });

  it.each<{
    readonly label: string;
    readonly expected: (
      actual: PromptRunShadowModeContinuationCorrelation,
    ) => PromptRunShadowModeContinuationCorrelation;
  }>([
    {
      label: 'original request',
      expected: actual => ({ ...actual, originalRequestRefId: 'req-other' }),
    },
    {
      label: 'successor request',
      expected: actual => ({ ...actual, successorRequestRefId: 'req-other' }),
    },
    {
      label: 'successor task',
      expected: actual => ({ ...actual, successorTaskRefId: 'task-other' }),
    },
    {
      label: 'connection principal',
      expected: actual => ({
        ...actual,
        claimedPrincipal: { ...actual.claimedPrincipal, connectionId: 'connection-other' },
      }),
    },
    {
      label: 'team principal',
      expected: actual => ({
        ...actual,
        claimedPrincipal: { ...actual.claimedPrincipal, claimedTeamId: 'team-other' },
      }),
    },
    {
      label: 'user principal',
      expected: actual => ({
        ...actual,
        claimedPrincipal: { ...actual.claimedPrincipal, claimedUserId: 'user-other' },
      }),
    },
    {
      label: 'coordination',
      expected: actual => ({ ...actual, coordinationId: 'coordination-other' }),
    },
    {
      label: 'original orchestrator run',
      expected: actual => ({ ...actual, originalOrchestratorRunId: 'orchestrator-other' }),
    },
    {
      label: 'sub-agent run',
      expected: actual => ({ ...actual, subAgentRunId: 'sub-agent-other' }),
    },
  ])('claims once and rejects a mismatched $label correlation', ({ expected }) => {
    const harness = dependencies();
    const readiness = new PromptRunShadowModeContinuationReadiness(harness.value);

    expect(
      readiness.deriveForContinuation(harness.preparedReceipt, expected(harness.correlation)),
    ).toBeUndefined();
    expect(harness.value.preparedSuccessorClaimant.claim).toHaveBeenCalledTimes(1);
    expect(harness.value.freshDerivationIssuer.issue).not.toHaveBeenCalled();
  });

  it('rejects an optional task-key presence mismatch even when both values are undefined', () => {
    const preparedCorrelation = continuationCorrelation();
    const harness = dependencies({ preparedCorrelation });
    const readiness = new PromptRunShadowModeContinuationReadiness(harness.value);
    const expected = {
      ...preparedCorrelation,
      successorTaskRefId: undefined,
    };

    expect(readiness.deriveForContinuation(harness.preparedReceipt, expected)).toBeUndefined();
    expect(harness.value.preparedSuccessorClaimant.claim).toHaveBeenCalledTimes(1);
    expect(harness.value.freshDerivationIssuer.issue).not.toHaveBeenCalled();
  });

  it.each([
    {
      label: 'surplus top-level key',
      expected: () => ({ ...continuationCorrelation('task-one'), authority: 'forged' }),
    },
    {
      label: 'surplus principal key',
      expected: () => ({
        ...continuationCorrelation('task-one'),
        claimedPrincipal: {
          ...continuationCorrelation('task-one').claimedPrincipal,
          role: 'forged',
        },
      }),
    },
  ])('rejects an inexact expected correlation with a $label before claiming', ({ expected }) => {
    const harness = dependencies();
    const readiness = new PromptRunShadowModeContinuationReadiness(harness.value);

    expect(
      readiness.deriveForContinuation(
        harness.preparedReceipt,
        expected() as unknown as PromptRunShadowModeContinuationCorrelation,
      ),
    ).toBeUndefined();
    expect(harness.value.preparedSuccessorClaimant.claim).not.toHaveBeenCalled();
    expect(harness.value.freshDerivationIssuer.issue).not.toHaveBeenCalled();
  });

  it('returns only a deep-frozen value-free dormant binding seed', () => {
    const harness = dependencies({
      purpose: 'task',
      workstreams: [{ workstream: 'implementation', evidenceRefs: ['task:implementation'] }],
      capabilities: [
        {
          capabilityId: 'workspace.read',
          requirement: 'required',
          evidenceRefs: ['task:workspace-read'],
        },
      ],
    });

    const result = new PromptRunShadowModeReadiness(harness.value).observe({
      requestRefId: 'req-binding-seed',
      taskRefId: 'task-private-correlation',
      content: 'private prompt body',
      candidateWorkspacePath: '/private/workspace',
      legacy: legacy(),
    });

    expect(result).toBe(harness.seedReceipt);
    const seed = harness.issuedSeeds[0];
    expect(seed).toMatchObject({
      schemaVersion: 1,
      mode: 'single_task',
      policyVersion: 'runtime-mode-policy-v1',
      workstreams: ['implementation'],
      workspaceStatus: 'present_untrusted',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(seed?.capabilityDecision)).toBe(true);
    expect(Object.isFrozen(seed?.budget)).toBe(true);
    expect(Object.isFrozen(seed?.evidenceRefs)).toBe(true);
    expect(JSON.stringify(result)).toBe('{}');
    const serialized = JSON.stringify(seed);
    for (const forbidden of [
      'private prompt body',
      '/private/workspace',
      'task-private-correlation',
      'modelTier',
      'reasoningEffort',
      'workflow',
      'selectionSource',
      'authorityRef',
      'provider',
      'RuntimeRouteSession',
    ]) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it.each(['decision-extra', 'decision-overlap', 'budget-extra', 'duplicate-evidence'] as const)(
    'returns no seed for forged nested Runtime material: %s',
    invalidNested => {
      const harness = dependencies({
        invalidNested,
        capabilities: [
          {
            capabilityId: 'workspace.read',
            requirement: 'required',
            evidenceRefs: ['task:workspace-read'],
          },
        ],
      });

      const result = new PromptRunShadowModeReadiness(harness.value).observe({
        requestRefId: `req-invalid-${invalidNested}`,
        content: 'hello',
        legacy: legacy(),
      });

      expect(result).toBeUndefined();
      expect(harness.records).toHaveLength(1);
      expect(harness.records[0]).toMatchObject({
        policyVersion: 'runtime-mode-policy-v1',
        selectedMode: 'communication',
      });
      expect(harness.records[0]?.mismatches).not.toContain('shadow_profile_derivation_unavailable');
    },
  );

  it('retains accepted trusted selection evidence in the issued seed', () => {
    const harness = dependencies({
      purpose: 'loop',
      trusted: {
        mode: 'single_task',
        source: 'trusted_request',
        evidenceRefs: ['trusted:mode-selection'],
      },
    });

    const result = new PromptRunShadowModeReadiness(harness.value).observe({
      requestRefId: 'req-trusted-selection',
      content: 'follow the plan',
      legacy: legacy(),
    });

    expect(result).toBe(harness.seedReceipt);
    expect(harness.issuedSeeds[0]?.mode).toBe('single_task');
    expect(harness.issuedSeeds[0]?.evidenceRefs).toContain('trusted:mode-selection');
  });

  it('keeps prompt wording out of selection and records an empty communication profile', () => {
    const harness = dependencies();
    const readiness = new PromptRunShadowModeReadiness(harness.value);

    readiness.observe({
      requestRefId: 'req-1',
      content: 'deep loop front back design development_open',
      candidateWorkspacePath: '/private/workspace',
      legacy: legacy(),
    });

    expect(harness.derive).toHaveBeenCalledWith({
      mode: 'communication',
      workstreams: [],
      capabilityRequests: [],
      workspace: { status: 'not_requested' },
      enforcementPosture: 'enforced',
    });
    expect(harness.records[0]).toMatchObject({
      purpose: 'communication',
      selectedMode: 'communication',
      workstreams: [],
      capabilityIds: [],
      workspaceStatus: 'not_requested',
      authorityLookupExpected: false,
      enforcementPosture: 'enforced',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
    expect(JSON.stringify(harness.records[0])).not.toContain('/private/workspace');
    expect(JSON.stringify(harness.records[0])).not.toContain('deep loop');
  });

  it('keeps public task identity only in the Conversation purpose call', () => {
    const harness = dependencies();

    new PromptRunShadowModeReadiness(harness.value).observe({
      requestRefId: 'req-correlation',
      taskRefId: 'task-public',
      content: 'hello',
      legacy: legacy(),
    });

    expect(harness.value.decideConversationPurpose.conduct).toHaveBeenCalledWith({
      content: 'hello',
      requestRefId: 'req-correlation',
      taskRefId: 'task-public',
    });
    for (const reader of [
      harness.value.trustedModeReader.read,
      harness.value.workstreamReader.read,
      harness.value.capabilityReader.read,
    ]) {
      expect(reader).toHaveBeenCalledWith({ requestRefId: 'req-correlation' });
    }
    expect(harness.records[0]).not.toHaveProperty('taskRefId');
    expect(JSON.stringify(harness.records[0])).not.toContain('task-public');
  });

  it('preserves a future value-free Runtime-owned policy version', () => {
    const harness = dependencies({ policyVersion: 'runtime-mode-policy-v2' });

    new PromptRunShadowModeReadiness(harness.value).observe({
      requestRefId: 'req-policy-v2',
      content: 'hello',
      legacy: legacy(),
    });

    expect(harness.records[0]?.policyVersion).toBe('runtime-mode-policy-v2');
  });

  it('degrades a value-bearing Runtime policy version instead of silently losing evidence', () => {
    const harness = dependencies({ policyVersion: 'runtime policy secret' });

    new PromptRunShadowModeReadiness(harness.value).observe({
      requestRefId: 'req-policy-invalid',
      content: 'hello',
      legacy: legacy(),
    });

    expect(harness.records).toEqual([
      expect.objectContaining({
        policyVersion: 'unavailable',
        mismatches: ['shadow_profile_derivation_unavailable'],
      }),
    ]);
  });

  it('projects a workspace candidate as present-untrusted only when capability evidence requests it', () => {
    const harness = dependencies({
      purpose: 'task',
      workstreams: [{ workstream: 'implementation', evidenceRefs: ['task:implementation'] }],
      capabilities: [
        {
          capabilityId: 'workspace.read',
          requirement: 'required',
          evidenceRefs: ['task:workspace-read'],
        },
      ],
    });
    const readiness = new PromptRunShadowModeReadiness(harness.value);

    readiness.observe({
      requestRefId: 'req-2',
      taskRefId: 'task-1',
      content: 'read the workspace',
      candidateWorkspacePath: '/private/workspace',
      legacy: legacy(),
    });

    expect(harness.derive).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'single_task',
        workstreams: ['implementation'],
        workspace: { status: 'present_untrusted', root: '/private/workspace' },
      }),
    );
    expect(harness.records[0]).toMatchObject({
      workspaceStatus: 'present_untrusted',
      authorityLookupExpected: true,
      capabilityIds: ['workspace.read'],
      trustedEvidenceCount: 2,
    });
    expect(JSON.stringify(harness.records[0])).not.toContain('/private/workspace');
  });

  it('passes development-open as posture only without changing selection or capability material', () => {
    const harness = dependencies({ purpose: 'task' });
    harness.value.postureReader.read.mockReturnValue('development_open');

    new PromptRunShadowModeReadiness(harness.value).observe({
      requestRefId: 'req-posture',
      content: 'implement this',
      candidateWorkspacePath: '/private/workspace',
      legacy: legacy(),
    });

    expect(harness.derive).toHaveBeenCalledWith({
      mode: 'single_task',
      workstreams: [],
      capabilityRequests: [],
      workspace: { status: 'not_requested' },
      enforcementPosture: 'development_open',
    });
    expect(harness.records[0]).toMatchObject({
      selectedMode: 'single_task',
      workstreams: [],
      capabilityIds: [],
      workspaceStatus: 'not_requested',
      authorityLookupExpected: false,
      enforcementPosture: 'development_open',
    });
  });

  it('degrades Runtime contract failure to a private unavailable record', () => {
    const harness = dependencies({ deriveThrows: true });

    expect(
      new PromptRunShadowModeReadiness(harness.value).observe({
        requestRefId: 'req-3',
        content: 'hello',
        legacy: legacy(),
      }),
    ).toBeUndefined();
    expect(harness.records).toEqual([
      expect.objectContaining({
        policyVersion: 'unavailable',
        selectedMode: 'communication',
        mismatches: ['shadow_profile_derivation_unavailable'],
        zeroGrant: 'unavailable',
        hardSafety: 'unavailable',
        finalEdgeEnforcement: 'unavailable',
      }),
    ]);
  });

  it.each(['zeroGrant', 'hardSafety', 'finalEdgeEnforcement'] as const)(
    'degrades a forged Runtime %s marker to private unavailable',
    forgedMarker => {
      const harness = dependencies({ forgedMarker });

      expect(() =>
        new PromptRunShadowModeReadiness(harness.value).observe({
          requestRefId: `req-forged-${forgedMarker}`,
          content: 'hello',
          legacy: legacy(),
        }),
      ).not.toThrow();
      expect(harness.records).toEqual([
        expect.objectContaining({
          policyVersion: 'unavailable',
          mismatches: ['shadow_profile_derivation_unavailable'],
          zeroGrant: 'unavailable',
          hardSafety: 'unavailable',
          finalEdgeEnforcement: 'unavailable',
        }),
      ]);
    },
  );

  it.each([
    'execution.zeroGrant',
    'execution.hardSafety',
    'execution.finalEdgeEnforcement',
    'capabilityDecision.zeroGrant',
  ] as const)('degrades a missing Runtime %s marker to private unavailable', missingMarker => {
    const harness = dependencies({ missingMarker });

    new PromptRunShadowModeReadiness(harness.value).observe({
      requestRefId: `req-missing-${missingMarker.replace('.', '-')}`,
      content: 'hello',
      legacy: legacy(),
    });

    expect(harness.records).toEqual([
      expect.objectContaining({
        policyVersion: 'unavailable',
        mismatches: ['shadow_profile_derivation_unavailable'],
        zeroGrant: 'unavailable',
        hardSafety: 'unavailable',
        finalEdgeEnforcement: 'unavailable',
      }),
    ]);
  });

  it('swallows recorder failure to preserve the legacy path', () => {
    const harness = dependencies();
    harness.value.recorder.record.mockImplementation(() => {
      throw new Error('recorder unavailable');
    });

    expect(
      new PromptRunShadowModeReadiness(harness.value).observe({
        requestRefId: 'req-4',
        content: 'hello',
        legacy: legacy(),
      }),
    ).toBe(harness.seedReceipt);
    expect(harness.issuedSeeds[0]).toMatchObject({
      mode: 'communication',
      policyVersion: 'runtime-mode-policy-v1',
    });
  });
});
