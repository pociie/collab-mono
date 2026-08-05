import type { FactoryProvider } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ROUTE_INSTRUCTION_REQUEST } from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  PREPARE_RUNTIME_EXECUTION,
  type RuntimeExecutionPreparation,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunGateEvaluationRecorder } from '../application/ports/outbound/run/prompt-run-gate-evaluation-recorder.js';
import { CONVERSATION_MODULE_PROVIDERS } from './conversation-module.providers.js';
import { RUNTIME_COLLABORATION_PROVIDERS } from './runtime-collaboration.providers.js';
import { createChatGatewayRuntimeExecutionPreparationUseCases } from './runtime-collaboration.providers.js';
import { LocalRuntimeExecutionEnvironmentService } from '../adapters/outbound/runtime/local-runtime-execution-environment.service.js';
import {
  createGatewayGatePostureMapper,
  type GatewayGatePostureMapper,
} from './gate-enforcement.providers.js';
import type { ValidatedGatewayGateConfiguration } from './gate-enforcement-configuration.js';

const openConfiguration: ValidatedGatewayGateConfiguration = Object.freeze({
  requestedMode: 'development_open',
  effectiveMode: 'development_open',
  environment: 'test',
  source: 'explicit_campaign',
  resolvedAt: 1_000,
  expiresAt: 5_000,
  campaign: Object.freeze({
    campaignId: 'campaign-1',
    enforcementMode: 'development_open',
    environment: 'test',
    activationScopes: Object.freeze(['request:req-1', 'workspace:/workspace/project']),
    allowedModules: Object.freeze(['conversation', 'agent-runtime']),
    allowedCapabilities: Object.freeze(['route-runtime-posture']),
    deniedCapabilities: Object.freeze(['public-contract-change']),
    allowedPathPrefixes: Object.freeze(['/workspace']),
    externalActions: 'deny',
    publicContractChanges: 'deny',
    workerBudget: 1,
    retryBudget: 1,
    owner: 'owner-1',
    reason: 'bounded mapping',
    expiresAt: '1970-01-01T00:00:05.000Z',
    rollbackPath: 'rollback://1',
  }),
});

describe('Gateway gate enforcement providers', () => {
  it('narrows by request/workspace/module/capability and rechecks expiry per handoff', () => {
    let now = 2_000;
    const mapper = createGatewayGatePostureMapper(openConfiguration, () => new Date(now));

    const matched = mapper.map({
      ownerModule: 'conversation',
      requestRefId: 'req-1',
      workspaceRoot: '/workspace/project',
    });
    expect(matched.scope).toMatchObject({
      effectiveMode: 'development_open',
      scopeStatus: 'matched',
    });
    expect(matched.runtimePosture).toMatchObject({
      mode: 'development_open',
      activation: {
        campaignId: 'campaign-1',
        approvedWorkspaceRoots: ['/workspace/project'],
      },
    });
    expect(Object.isFrozen(matched.runtimePosture)).toBe(true);

    expect(
      mapper.map({
        ownerModule: 'conversation',
        requestRefId: 'req-miss',
        workspaceRoot: '/workspace/project',
      }).scope,
    ).toMatchObject({
      effectiveMode: 'development_open',
      scopeStatus: 'matched',
    });

    expect(
      mapper.map({
        ownerModule: 'conversation',
        requestRefId: 'req-miss',
        workspaceRoot: '/workspace/other',
      }).scope,
    ).toMatchObject({
      effectiveMode: 'enforced',
      reasons: ['gate_activation_scope_miss'],
    });

    now = 5_000;
    expect(
      mapper.map({
        ownerModule: 'agent-runtime',
        requestRefId: 'req-1',
        workspaceRoot: '/workspace/project',
      }).scope,
    ).toMatchObject({
      effectiveMode: 'enforced',
      scopeStatus: 'expired',
      reasons: ['gate_campaign_expired'],
    });
  });

  it('maps an owner-unprovable session scope to explicit enforced posture', () => {
    const configuration: ValidatedGatewayGateConfiguration = {
      ...openConfiguration,
      campaign: {
        ...openConfiguration.campaign,
        activationScopes: ['session:session-1'],
      },
    };
    const mapper = createGatewayGatePostureMapper(configuration, () => new Date(2_000));

    expect(
      mapper.map({
        ownerModule: 'conversation',
        requestRefId: 'req-1',
        workspaceRoot: '/workspace/project',
      }).scope,
    ).toMatchObject({
      effectiveMode: 'enforced',
      scopeStatus: 'missed',
      reasons: ['gate_activation_scope_miss'],
    });
  });

  it('uses the same per-call governed adapter for deterministic and structured decisions', () => {
    const provider = CONVERSATION_MODULE_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === ROUTE_INSTRUCTION_REQUEST,
    ) as FactoryProvider;
    const mapper: GatewayGatePostureMapper = createGatewayGatePostureMapper(
      openConfiguration,
      () => new Date(2_000),
    );
    const recordConversation = vi.fn();
    const recorder: PromptRunGateEvaluationRecorder = {
      recordConversation,
      recordRuntime: vi.fn(),
    };
    const route = provider.useFactory(mapper, recorder);

    const deterministic = route.conduct({
      content: '현재 상태를 알려줘',
      requestRefId: 'req-1',
      workspacePath: '/workspace/project',
      hasWriteAccess: false,
    });
    const structured = route.conduct({
      content: '현재 상태를 알려줘',
      requestRefId: 'req-1',
      workspacePath: '/workspace/project',
      hasWriteAccess: false,
      structuredJudgement: {
        primaryIntent: 'inspect_status',
        workflowTopology: 'direct',
        actionAuthority: 'read_only',
        complexity: 'simple',
        risk: 'low',
        needsHumanDecision: false,
        needsMoreContext: false,
        selectedAgentIds: [],
        requiredCapabilities: [],
        requiredContextKinds: [],
        recommendedModelTier: 'default',
        confidence: 0.9,
        reasoning: 'structured test decision',
      },
    });

    expect(recordConversation).toHaveBeenCalledTimes(2);
    const firstEvaluation = recordConversation.mock.calls[0]?.[0].evaluation;
    const secondEvaluation = recordConversation.mock.calls[1]?.[0].evaluation;
    expect(firstEvaluation.evaluatedDecision).toBe(firstEvaluation.effectiveDecision);
    expect(secondEvaluation.evaluatedDecision).toBe(secondEvaluation.effectiveDecision);
    expect(Object.isFrozen(deterministic.routeContract)).toBe(true);
    expect(Object.isFrozen(structured.routeContract)).toBe(true);
    expect(deterministic.routeContract.toolPolicy.workspaceEdit).not.toBe('allowed');
    expect(structured.routeContract.toolPolicy.workspaceEdit).not.toBe('allowed');
  });

  it('uses only the existing runtime environment facts and retains the exact owner result', () => {
    const provider = RUNTIME_COLLABORATION_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === PREPARE_RUNTIME_EXECUTION,
    ) as FactoryProvider;
    const mapper = createGatewayGatePostureMapper(openConfiguration, () => new Date(2_000));
    const toolPolicy = Object.freeze({
      workspaceEdit: 'disabled' as const,
      providerNativeTools: 'disabled' as const,
    });
    const rawSandbox = Object.freeze({
      kind: 'runtime-filesystem-sandbox' as const,
      mode: 'read_only' as const,
      workspaceRoot: '/workspace/project',
      artifactRoot: '/workspace/.collab.artifact',
      sessionRoot: '/workspace/.collab.artifact/session',
      tempRoot: '/workspace/.collab.artifact/tmp',
      readRoots: Object.freeze(['/workspace/project']),
      writeRoots: Object.freeze(['/workspace/.collab.artifact']),
      mounts: Object.freeze([]),
      blockedPatterns: Object.freeze([]),
      allowSymlink: false,
      maxReadBytes: 1,
      maxWriteBytes: 1,
      execution: Object.freeze({
        surface: 'workflow_ai_client' as const,
        cwd: '/workspace/project',
        allowedExecutables: Object.freeze([]),
        inheritEnvironment: false,
        providerNativeTools: 'disabled' as const,
      }),
    });
    let ownerInput: Record<string, unknown> | undefined;
    const runtimeAccess = Object.freeze({
      posture: Object.freeze({
        mode: 'development_open' as const,
        environment: 'test' as const,
        activation: Object.freeze({
          campaignId: 'campaign-1',
          actor: 'owner-1',
          reason: 'bounded mapping',
          scopeRefs: Object.freeze(['request:req-1', 'workspace:/workspace/project']),
          approvedWorkspaceRoots: Object.freeze(['/workspace/project']),
          activatedAt: 1_000,
          expiresAt: 5_000,
          rollbackRef: 'rollback://1',
        }),
      }),
      effectiveToolPolicy: toolPolicy,
      sandbox: rawSandbox,
      evaluations: Object.freeze([
        Object.freeze({
          ruleId: 'runtime.posture.development_open_empty_allowlist',
          target: 'posture' as const,
          strength: 'development_gate' as const,
          enforcementMode: 'development_open' as const,
          evaluatedDecision: 'allow' as const,
          effectiveDecision: 'allow' as const,
          wouldBlock: false,
          reason: 'runtime_posture_development_open_empty_allowlist',
          scopeRefs: Object.freeze(['request:req-1', 'workspace:/workspace/project']),
          observedAt: 2_000,
        }),
      ]),
    });
    const ownerResult = Object.freeze({ runtimeAccess });
    const composition = {
      prepareRuntimeExecution: {
        conduct(input: Record<string, unknown>) {
          ownerInput = input;
          return ownerResult;
        },
      },
    };
    const recordRuntime = vi.fn();
    const recorder = { recordConversation: vi.fn(), recordRuntime };
    const runtimeEnvironment = {
      configuredSurface: vi.fn(() => undefined),
      usesUnifiedRuntimeDriver: vi.fn(() => true),
      filesystemSandboxFor: vi.fn(() => rawSandbox),
    };
    const prepare = provider.useFactory(composition, mapper, recorder, runtimeEnvironment);

    const returned = prepare.conduct({
      id: 'prep-1',
      requestRefId: 'req-1',
      runId: 'run-1',
      manifestId: 'manifest-1',
      route: 'model_response',
      workspacePath: '/workspace/project',
      content: 'private prompt',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'flow-1',
      agentSource: 'dynamic-fallback',
      toolPolicy,
    });

    expect(returned).toBe(ownerResult);
    expect(runtimeEnvironment.configuredSurface).toHaveBeenCalledTimes(1);
    expect(runtimeEnvironment.filesystemSandboxFor).toHaveBeenCalledWith({
      workspacePath: '/workspace/project',
      toolPolicy,
      executionSurface: undefined,
    });
    expect(ownerInput?.runtimeAccess).toMatchObject({
      workspaceRoot: rawSandbox.workspaceRoot,
      artifactRoot: rawSandbox.artifactRoot,
      sessionRoot: rawSandbox.sessionRoot,
      tempRoot: rawSandbox.tempRoot,
      surface: rawSandbox.execution.surface,
      posture: { mode: 'development_open' },
    });
    expect(recordRuntime).toHaveBeenCalledWith(
      expect.objectContaining({
        evaluation: expect.objectContaining({
          posture: 'development_open',
        }),
      }),
    );
  });

  it('omits absent filesystem roots instead of sending malformed optional runtime access material', () => {
    const provider = RUNTIME_COLLABORATION_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === PREPARE_RUNTIME_EXECUTION,
    ) as FactoryProvider;
    const mapper = createGatewayGatePostureMapper(
      {
        requestedMode: 'enforced',
        effectiveMode: 'enforced',
        environment: 'test',
        source: 'explicit',
        resolvedAt: 2_000,
      },
      () => new Date(2_000),
    );
    const toolPolicy = Object.freeze({
      workspaceEdit: 'disabled' as const,
      providerNativeTools: 'disabled' as const,
    });
    const rawSandbox = Object.freeze({
      kind: 'runtime-filesystem-sandbox' as const,
      mode: 'disabled' as const,
      workspaceRoot: undefined,
      artifactRoot: undefined,
      sessionRoot: undefined,
      tempRoot: undefined,
      readRoots: Object.freeze([]),
      writeRoots: Object.freeze([]),
      mounts: Object.freeze([]),
      blockedPatterns: Object.freeze([]),
      allowSymlink: false,
      maxReadBytes: 1,
      maxWriteBytes: 1,
      execution: Object.freeze({
        surface: 'workflow_ai_client' as const,
        cwd: undefined,
        allowedExecutables: Object.freeze([]),
        inheritEnvironment: false,
        providerNativeTools: 'disabled' as const,
      }),
    });
    let ownerInput: Record<string, unknown> | undefined;
    const runtimeAccess = Object.freeze({
      posture: Object.freeze({ mode: 'enforced' as const, environment: 'test' as const }),
      effectiveToolPolicy: toolPolicy,
      sandbox: rawSandbox,
      evaluations: Object.freeze([
        Object.freeze({
          ruleId: 'runtime.posture.enforced',
          target: 'posture' as const,
          strength: 'development_gate' as const,
          enforcementMode: 'enforced' as const,
          evaluatedDecision: 'allow' as const,
          effectiveDecision: 'allow' as const,
          wouldBlock: false,
          reason: 'runtime_posture_explicit_enforced',
          scopeRefs: Object.freeze([]),
          observedAt: 2_000,
        }),
      ]),
    });
    const prepare = provider.useFactory(
      {
        prepareRuntimeExecution: {
          conduct(input: Record<string, unknown>) {
            ownerInput = input;
            return Object.freeze({ runtimeAccess });
          },
        },
      },
      mapper,
      { recordConversation: vi.fn(), recordRuntime: vi.fn() },
      {
        configuredSurface: vi.fn(() => undefined),
        filesystemSandboxFor: vi.fn(() => rawSandbox),
      },
    );

    expect(() =>
      prepare.conduct({
        id: 'prep-workspaceless',
        requestRefId: 'req-workspaceless',
        runId: 'run-workspaceless',
        manifestId: 'manifest-workspaceless',
        route: 'model_response',
        content: 'explain the current status',
        workAreaIds: [],
        boundFlowIds: ['orchestrator-dynamic'],
        primaryFlowId: 'orchestrator-dynamic',
        agentSource: 'dynamic-fallback',
        toolPolicy,
      }),
    ).not.toThrow();
    expect(ownerInput?.runtimeAccess).toEqual({
      posture: { mode: 'enforced', environment: 'test' },
      surface: 'workflow_ai_client',
    });
    expect(Object.keys(ownerInput?.runtimeAccess as object).sort()).toEqual(['posture', 'surface']);
  });

  it('fails before recording when an owner result is missing or malformed', () => {
    const provider = RUNTIME_COLLABORATION_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === PREPARE_RUNTIME_EXECUTION,
    ) as FactoryProvider;
    const mapper = createGatewayGatePostureMapper(openConfiguration, () => new Date(2_000));
    const rawSandbox = {
      workspaceRoot: '/workspace/project',
      artifactRoot: '/workspace/artifact',
      sessionRoot: '/workspace/session',
      tempRoot: '/workspace/temp',
      execution: { surface: 'workflow_ai_client' },
    };
    const recorder = { recordConversation: vi.fn(), recordRuntime: vi.fn() };
    const environment = {
      configuredSurface: vi.fn(() => undefined),
      filesystemSandboxFor: vi.fn(() => rawSandbox),
    };
    const request = {
      id: 'prep-1',
      requestRefId: 'req-1',
      runId: 'run-1',
      manifestId: 'manifest-1',
      route: 'model_response',
      workspacePath: '/workspace/project',
      content: 'private prompt',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'flow-1',
      agentSource: 'dynamic-fallback',
      toolPolicy: { workspaceEdit: 'disabled', providerNativeTools: 'disabled' },
    };
    const missing = provider.useFactory(
      { prepareRuntimeExecution: { conduct: () => ({}) } },
      mapper,
      recorder,
      environment,
    );
    expect(() => missing.conduct(request)).toThrow(
      'runtime gate posture relaxation not authorized',
    );
    expect(recorder.recordRuntime).not.toHaveBeenCalled();

    const activated = provider.useFactory(
      {
        prepareRuntimeExecution: {
          conduct: () => ({
            runtimeAccess: {
              posture: {
                mode: 'development_open',
                environment: 'test',
                activation: { campaignId: 'campaign-1' },
              },
              effectiveToolPolicy: { workspaceEdit: 'allowed', providerNativeTools: 'disabled' },
              sandbox: rawSandbox,
              evaluations: [],
            },
          }),
        },
      },
      mapper,
      recorder,
      environment,
    );
    expect(() =>
      activated.conduct({
        ...request,
        toolPolicy: { workspaceEdit: 'allowed', providerNativeTools: 'disabled' },
      }),
    ).toThrow('runtime gate posture relaxation not authorized');
    expect(recorder.recordRuntime).not.toHaveBeenCalled();
  });

  it('passes a real owner preparation with strict-parity raw environment facts', () => {
    const provider = RUNTIME_COLLABORATION_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === PREPARE_RUNTIME_EXECUTION,
    ) as FactoryProvider;
    const now = Date.now();
    const configuration: ValidatedGatewayGateConfiguration = {
      ...openConfiguration,
      resolvedAt: now - 1_000,
      expiresAt: now + 60_000,
      campaign: {
        ...openConfiguration.campaign,
        expiresAt: new Date(now + 60_000).toISOString(),
      },
    };
    const mapper = createGatewayGatePostureMapper(configuration, () => new Date(now));
    const recorder = { recordConversation: vi.fn(), recordRuntime: vi.fn() };
    const environment = new LocalRuntimeExecutionEnvironmentService({
      collabRoot: () => '/workspace/project',
      cwd: () => '/workspace/project',
    });
    const composition = createChatGatewayRuntimeExecutionPreparationUseCases();
    const runtimeRouteSession = composition.openRuntimeRouteSession.open();
    const prepare = provider.useFactory(composition, mapper, recorder, environment);

    const result = prepare.conduct({
      id: 'prep-real',
      requestRefId: 'req-1',
      runId: 'run-real',
      manifestId: 'manifest-real',
      route: 'model_response',
      workspacePath: '/workspace/project',
      content: 'private prompt',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'flow-1',
      agentSource: 'dynamic-fallback',
      toolPolicy: {
        workspaceEdit: 'disabled',
        providerNativeTools: 'disabled',
      },
      runtimeRouteSession,
    });

    expect(result.runtimeAccess.posture).toMatchObject({
      mode: 'development_open',
      activation: { campaignId: 'campaign-1' },
    });
    expect(
      result.runtimeAccess.evaluations.every(
        evaluation => evaluation.evaluatedDecision === evaluation.effectiveDecision,
      ),
    ).toBe(true);
    expect(recorder.recordRuntime).toHaveBeenCalledWith(
      expect.objectContaining({
        evaluation: expect.objectContaining({ posture: 'development_open' }),
      }),
    );
    composition.closeRuntimeRouteSession.close(runtimeRouteSession);

    const scopeMissMapper = createGatewayGatePostureMapper(
      {
        ...configuration,
        campaign: {
          ...configuration.campaign,
          activationScopes: ['session:unprovable-session'],
        },
      },
      () => new Date(now),
    );
    const scopeMissSession = composition.openRuntimeRouteSession.open();
    const scopeMissPrepare = provider.useFactory(
      composition,
      scopeMissMapper,
      recorder,
      environment,
    );
    const scopeMissResult = scopeMissPrepare.conduct({
      id: 'prep-scope-miss',
      requestRefId: 'req-1',
      runId: 'run-scope-miss',
      manifestId: 'manifest-scope-miss',
      route: 'model_response',
      workspacePath: '/workspace/project',
      content: 'private prompt',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'flow-1',
      agentSource: 'dynamic-fallback',
      toolPolicy: {
        workspaceEdit: 'disabled',
        providerNativeTools: 'disabled',
      },
      runtimeRouteSession: scopeMissSession,
    });
    expect(scopeMissResult.runtimeAccess.posture).toEqual({
      mode: 'enforced',
      environment: 'test',
    });
    composition.closeRuntimeRouteSession.close(scopeMissSession);
  });

  it('keeps actual-owner effective carriers equivalent across enforced, mapped, and scope-miss postures', () => {
    const provider = RUNTIME_COLLABORATION_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === PREPARE_RUNTIME_EXECUTION,
    ) as FactoryProvider;
    const now = Date.now();
    const testOpen: ValidatedGatewayGateConfiguration = {
      ...openConfiguration,
      resolvedAt: now - 1_000,
      expiresAt: now + 60_000,
      campaign: {
        ...openConfiguration.campaign,
        expiresAt: new Date(now + 60_000).toISOString(),
      },
    };
    const localOpen: ValidatedGatewayGateConfiguration = {
      ...testOpen,
      environment: 'local',
      campaign: { ...testOpen.campaign, environment: 'local' },
    };
    const scopeMiss: ValidatedGatewayGateConfiguration = {
      ...testOpen,
      campaign: { ...testOpen.campaign, activationScopes: ['session:unprovable-session'] },
    };
    const defaultEnforced: ValidatedGatewayGateConfiguration = {
      requestedMode: 'enforced',
      effectiveMode: 'enforced',
      environment: 'production',
      source: 'default',
      resolvedAt: now,
    };
    const explicitEnforced: ValidatedGatewayGateConfiguration = {
      ...defaultEnforced,
      source: 'explicit',
    };

    function runOwner(configuration: ValidatedGatewayGateConfiguration, label: string) {
      const environment = new LocalRuntimeExecutionEnvironmentService({
        collabRoot: () => '/workspace/project',
        cwd: () => '/workspace/project',
      });
      const toolPolicy = {
        workspaceEdit: 'disabled' as const,
        providerNativeTools: 'disabled' as const,
      };
      const rawSandbox = environment.filesystemSandboxFor({
        workspacePath: '/workspace/project',
        toolPolicy,
        executionSurface: undefined,
      });
      const composition = createChatGatewayRuntimeExecutionPreparationUseCases();
      const runtimeRouteSession = composition.openRuntimeRouteSession.open();
      let exactOwnerResult: RuntimeExecutionPreparation | undefined;
      const prepare = provider.useFactory(
        {
          prepareRuntimeExecution: {
            conduct(input: Parameters<typeof composition.prepareRuntimeExecution.conduct>[0]) {
              exactOwnerResult = composition.prepareRuntimeExecution.conduct(input);
              return exactOwnerResult;
            },
          },
        },
        createGatewayGatePostureMapper(configuration, () => new Date(now)),
        { recordConversation: vi.fn(), recordRuntime: vi.fn() },
        environment,
      );
      const result = prepare.conduct({
        id: `prep-${label}`,
        requestRefId: 'req-1',
        runId: `run-${label}`,
        manifestId: `manifest-${label}`,
        route: 'model_response',
        workspacePath: '/workspace/project',
        content: 'private prompt',
        workAreaIds: [],
        boundFlowIds: [],
        primaryFlowId: 'flow-1',
        agentSource: 'dynamic-fallback',
        toolPolicy,
        runtimeRouteSession,
      });
      composition.closeRuntimeRouteSession.close(runtimeRouteSession);

      expect(result, label).toBe(exactOwnerResult);
      expect(result.runtimeAccess, label).toBe(exactOwnerResult?.runtimeAccess);
      expect(result.runtimeAccess.effectiveToolPolicy, label).toBe(
        exactOwnerResult?.runtimeAccess.effectiveToolPolicy,
      );
      expect(result.runtimeAccess.sandbox, label).toBe(exactOwnerResult?.runtimeAccess.sandbox);
      expect(result.runtimeAccess.effectiveBlockingGuardrail, label).toBe(
        exactOwnerResult?.runtimeAccess.effectiveBlockingGuardrail,
      );
      expect(result.runtimeAccess.sandbox, label).not.toEqual(rawSandbox);
      expect(result.runtimeAccess.sandbox.writeRoots, label).not.toEqual(rawSandbox.writeRoots);
      expect(result.runtimeAccess.sandbox.mounts, label).not.toEqual(rawSandbox.mounts);
      expect(
        result.runtimeAccess.evaluations.every(
          evaluation => !Object.prototype.hasOwnProperty.call(evaluation, 'syntheticApproval'),
        ),
        label,
      ).toBe(true);
      return result;
    }

    const enforced = runOwner(defaultEnforced, 'default-enforced');
    const explicit = runOwner(explicitEnforced, 'explicit-enforced');
    const local = runOwner(localOpen, 'local-open');
    const test = runOwner(testOpen, 'test-open');
    const missed = runOwner(scopeMiss, 'scope-miss');

    expect(explicit.runtimeAccess.posture).toEqual(enforced.runtimeAccess.posture);
    expect(explicit.runtimeAccess.effectiveToolPolicy).toEqual(
      enforced.runtimeAccess.effectiveToolPolicy,
    );
    expect(explicit.runtimeAccess.sandbox).toEqual(enforced.runtimeAccess.sandbox);
    expect(
      explicit.runtimeAccess.evaluations.map(
        ({ observedAt: _observedAt, ...evaluation }) => evaluation,
      ),
    ).toEqual(
      enforced.runtimeAccess.evaluations.map(
        ({ observedAt: _observedAt, ...evaluation }) => evaluation,
      ),
    );
    for (const result of [local, test, missed]) {
      expect(result.runtimeAccess.effectiveToolPolicy).toEqual(
        enforced.runtimeAccess.effectiveToolPolicy,
      );
      expect(result.runtimeAccess.sandbox).toEqual(enforced.runtimeAccess.sandbox);
      expect(result.guardrails).toEqual(enforced.guardrails);
      expect(result.blockingGuardrail).toEqual(enforced.blockingGuardrail);
      expect(result.runtimeAccess.effectiveBlockingGuardrail).toEqual(
        enforced.runtimeAccess.effectiveBlockingGuardrail,
      );
    }
    expect(local.runtimeAccess.posture).toMatchObject({
      mode: 'development_open',
      environment: 'local',
    });
    expect(test.runtimeAccess.posture).toMatchObject({
      mode: 'development_open',
      environment: 'test',
    });
    expect(missed.runtimeAccess.posture).toEqual({ mode: 'enforced', environment: 'test' });
    expect(
      [enforced, explicit, local, test, missed].map(
        result =>
          result.runtimeAccess.evaluations.find(evaluation => evaluation.target === 'posture')
            ?.ruleId,
      ),
    ).toEqual([
      'runtime.posture.enforced',
      'runtime.posture.enforced',
      'runtime.posture.development_open_empty_allowlist',
      'runtime.posture.development_open_empty_allowlist',
      'runtime.posture.enforced',
    ]);
  });
});
