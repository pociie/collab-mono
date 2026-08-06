import type { FactoryProvider } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { LocalRuntimeExecutionEnvironmentService } from '../adapters/outbound/runtime/local-runtime-execution-environment.service.js';
import {
  PREPARE_RUNTIME_EXECUTION,
  type RuntimeExecutionPreparation,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunGateEvaluationRecorder } from '../application/ports/outbound/run/prompt-run-gate-evaluation-recorder.js';
import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '../application/ports/outbound/runtime/runtime-read-model.js';
import {
  GatewayGateEnforcementConfigurationAdapter,
  type GatewayGateConfigurationEnvironment,
} from './gate-enforcement-configuration.js';
import { createGatewayGatePostureMapper } from './gate-enforcement.providers.js';
import { RUNTIME_COLLABORATION_PROVIDERS } from './runtime-collaboration.providers.js';

const NOW = 10_000;
const REQUEST_ID = 'req-runtime-warning';
const WORKSPACE = '/workspace/project';
const TOOL_POLICY = Object.freeze({
  workspaceEdit: 'disabled' as const,
  providerNativeTools: 'disabled' as const,
});

function campaignEnvironment(
  environment: 'local' | 'test',
  activationScopes: readonly string[] = [`request:${REQUEST_ID}`, `workspace:${WORKSPACE}`],
): GatewayGateConfigurationEnvironment {
  return {
    COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
    COLLAB_GATE_ENVIRONMENT: environment,
    COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify({
      campaignId: `warning-${environment}`,
      enforcementMode: 'development_open',
      environment,
      activationScopes,
      allowedModules: ['agent-runtime'],
      allowedCapabilities: ['route-runtime-posture'],
      deniedCapabilities: ['public-contract-change'],
      allowedPathPrefixes: ['/workspace'],
      externalActions: 'deny',
      publicContractChanges: 'deny',
      workerBudget: 1,
      retryBudget: 1,
      owner: 'runtime-warning-owner',
      reason: 'strict owner warning contract',
      expiresAt: new Date(NOW + 60_000).toISOString(),
      rollbackPath: 'rollback://runtime-warning',
    }),
    NODE_ENV: 'test',
  };
}

function runtimeProvider(): FactoryProvider {
  return RUNTIME_COLLABORATION_PROVIDERS.find(
    entry =>
      typeof entry === 'object' &&
      'provide' in entry &&
      entry.provide === PREPARE_RUNTIME_EXECUTION,
  ) as FactoryProvider;
}

function runtimeEnvironment() {
  return new LocalRuntimeExecutionEnvironmentService({
    collabRoot: () => WORKSPACE,
    cwd: () => WORKSPACE,
  });
}

function runtimeRequest(toolPolicy: WorkflowAIToolPolicy = TOOL_POLICY) {
  return {
    id: 'prep-runtime-warning',
    requestRefId: REQUEST_ID,
    runId: 'run-runtime-warning',
    manifestId: 'manifest-runtime-warning',
    route: 'model_response',
    workspacePath: WORKSPACE,
    content: 'preserve owner warning',
    workAreaIds: [],
    boundFlowIds: [],
    primaryFlowId: 'flow-runtime-warning',
    agentSource: 'dynamic-fallback',
    toolPolicy,
  };
}

function strictMapper(environment: GatewayGateConfigurationEnvironment) {
  const clock = () => new Date(NOW);
  const configuration = new GatewayGateEnforcementConfigurationAdapter(
    environment,
    clock,
  ).resolve();
  return createGatewayGatePostureMapper(configuration, clock);
}

function warningOwnerResult(input: {
  readonly posture: Record<string, unknown>;
  readonly sandbox: RuntimeFilesystemSandboxPolicy;
  readonly toolPolicy?: WorkflowAIToolPolicy;
  readonly evaluatedDecision?: string;
  readonly effectiveDecision?: string;
  readonly wouldBlock?: boolean;
  readonly includeSyntheticApproval?: boolean;
  readonly syntheticApproval?: unknown;
}): RuntimeExecutionPreparation {
  const developmentOpen = input.posture.mode === 'development_open';
  const scopeRefs = developmentOpen
    ? ((input.posture.activation as { readonly scopeRefs: readonly string[] }).scopeRefs ?? [])
    : [];
  const warningEvaluation = Object.freeze({
    ruleId: 'runtime.hook.reviewExecution',
    target: 'hook',
    strength: 'hard_safety',
    enforcementMode: input.posture.mode,
    evaluatedDecision: input.evaluatedDecision ?? 'warn',
    effectiveDecision: input.effectiveDecision ?? 'allow_with_warning',
    wouldBlock: input.wouldBlock ?? false,
    reason: 'runtime_guardrail_decision_preserved',
    scopeRefs,
    observedAt: NOW,
    ...(input.includeSyntheticApproval ? { syntheticApproval: input.syntheticApproval } : {}),
  });
  const finalGuardrail = Object.freeze({
    hookName: 'validateHandoffPackage',
    event: 'before_subagent_start',
    decision: 'block',
    reason: 'final strict guardrail',
    traceLabels: Object.freeze(['handoff:blocked']),
  });
  return {
    runtimeAccess: Object.freeze({
      posture: input.posture,
      effectiveToolPolicy: input.toolPolicy ?? TOOL_POLICY,
      sandbox: input.sandbox,
      evaluations: Object.freeze([
        Object.freeze({
          ruleId: developmentOpen
            ? 'runtime.posture.development_open_empty_allowlist'
            : 'runtime.posture.enforced',
          target: 'posture',
          strength: 'development_gate',
          enforcementMode: input.posture.mode,
          evaluatedDecision: 'allow',
          effectiveDecision: 'allow',
          wouldBlock: false,
          reason: developmentOpen
            ? 'runtime_posture_development_open_empty_allowlist'
            : 'runtime_posture_explicit_enforced',
          scopeRefs,
          observedAt: NOW,
        }),
        warningEvaluation,
        Object.freeze({
          ruleId: 'runtime.hook.validateHandoffPackage',
          target: 'handoff',
          strength: 'hard_safety',
          enforcementMode: input.posture.mode,
          evaluatedDecision: 'block',
          effectiveDecision: 'block',
          wouldBlock: true,
          scopeRefs,
          observedAt: NOW,
        }),
      ]),
      effectiveBlockingGuardrail: finalGuardrail,
    }),
  } as RuntimeExecutionPreparation;
}

function executeOwnerResult(input: {
  readonly environment: GatewayGateConfigurationEnvironment;
  readonly owner?: (context: {
    readonly posture: Record<string, unknown>;
    readonly sandbox: RuntimeFilesystemSandboxPolicy;
  }) => RuntimeExecutionPreparation;
}) {
  const environment = runtimeEnvironment();
  const request = runtimeRequest();
  const rawSandbox = environment.filesystemSandboxFor({
    workspacePath: request.workspacePath,
    toolPolicy: request.toolPolicy,
    executionSurface: undefined,
  });
  let exactOwnerResult: RuntimeExecutionPreparation | undefined;
  const composition = {
    prepareRuntimeExecution: {
      conduct(ownerInput: {
        readonly runtimeAccess: { readonly posture: Record<string, unknown> };
      }) {
        exactOwnerResult = (input.owner ?? warningOwnerResult)({
          posture: ownerInput.runtimeAccess.posture,
          sandbox: rawSandbox,
        });
        return exactOwnerResult;
      },
    },
  };
  const recordRuntime = vi.fn();
  const recorder: PromptRunGateEvaluationRecorder = {
    recordConversation: vi.fn(),
    recordRuntime,
  };
  const prepare = runtimeProvider().useFactory(
    composition,
    strictMapper(input.environment),
    recorder,
    environment,
  );
  const returned = prepare.conduct(request);

  return { exactOwnerResult, rawSandbox, recordRuntime, returned };
}

function expectOwnerRejected(
  owner: (context: {
    readonly posture: Record<string, unknown>;
    readonly sandbox: RuntimeFilesystemSandboxPolicy;
  }) => RuntimeExecutionPreparation,
  environmentInput: GatewayGateConfigurationEnvironment = {},
): void {
  const environment = runtimeEnvironment();
  const request = runtimeRequest();
  const sandbox = environment.filesystemSandboxFor({
    workspacePath: request.workspacePath,
    toolPolicy: request.toolPolicy,
    executionSurface: undefined,
  });
  const recordRuntime = vi.fn();
  const driver = vi.fn();
  const prepare = runtimeProvider().useFactory(
    {
      prepareRuntimeExecution: {
        conduct(input: { readonly runtimeAccess: { readonly posture: Record<string, unknown> } }) {
          return owner({ posture: input.runtimeAccess.posture, sandbox });
        },
      },
    },
    strictMapper(environmentInput),
    { recordConversation: vi.fn(), recordRuntime },
    environment,
  );

  expect(() => driver(prepare.conduct(request))).toThrow(
    'runtime gate posture relaxation not authorized',
  );
  expect(recordRuntime).not.toHaveBeenCalled();
  expect(driver).not.toHaveBeenCalled();
}

function replacePostureEvaluation(
  result: RuntimeExecutionPreparation,
  replacement: Record<string, unknown>,
): RuntimeExecutionPreparation {
  return {
    ...result,
    runtimeAccess: {
      ...result.runtimeAccess,
      evaluations: result.runtimeAccess.evaluations.map((evaluation, index) =>
        index === 0 ? ({ ...evaluation, ...replacement } as never) : evaluation,
      ),
    },
  };
}

function expectWarningPassThrough(result: ReturnType<typeof executeOwnerResult>): void {
  expect(result.returned).toBe(result.exactOwnerResult);
  expect(result.returned.runtimeAccess.effectiveToolPolicy).toBe(
    result.exactOwnerResult?.runtimeAccess.effectiveToolPolicy,
  );
  expect(result.returned.runtimeAccess.sandbox).toBe(
    result.exactOwnerResult?.runtimeAccess.sandbox,
  );
  const warning = result.returned.runtimeAccess.evaluations[1];
  expect(warning).toMatchObject({
    evaluatedDecision: 'warn',
    effectiveDecision: 'allow_with_warning',
    wouldBlock: false,
  });
  expect(result.returned.runtimeAccess.effectiveBlockingGuardrail).toBe(
    result.exactOwnerResult?.runtimeAccess.effectiveBlockingGuardrail,
  );
  expect(result.recordRuntime).toHaveBeenCalledWith(
    expect.objectContaining({
      evaluation: expect.objectContaining({
        rules: expect.arrayContaining([
          expect.objectContaining({
            evaluatedDecision: 'warn',
            effectiveDecision: 'allow_with_warning',
            wouldBlock: false,
          }),
        ]),
      }),
    }),
  );
}

describe('Gateway Runtime strict warning owner contract', () => {
  it.each([
    ['omitted/default enforced', {}],
    [
      'explicit enforced',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'enforced',
        COLLAB_GATE_ENVIRONMENT: 'production',
      },
    ],
  ] as const)('passes through %s warning evidence unchanged', (_label, environment) => {
    const result = executeOwnerResult({ environment });

    expectWarningPassThrough(result);
    expect(result.returned.runtimeAccess.posture).toEqual({
      mode: 'enforced',
      environment: 'production',
    });
  });

  it.each(['local', 'test'] as const)(
    'passes through matched %s development-open warning evidence without capability drift',
    environment => {
      const result = executeOwnerResult({ environment: campaignEnvironment(environment) });

      expectWarningPassThrough(result);
      expect(result.returned.runtimeAccess.posture).toMatchObject({
        mode: 'development_open',
        environment,
        activation: { campaignId: `warning-${environment}` },
      });
      expect(result.returned.runtimeAccess.effectiveToolPolicy).toEqual(TOOL_POLICY);
    },
  );

  it('passes through a scope-miss enforced warning while retaining requested campaign evidence privately', () => {
    const result = executeOwnerResult({
      environment: campaignEnvironment('test', ['request:another-request']),
    });

    expectWarningPassThrough(result);
    expect(result.returned.runtimeAccess.posture).toEqual({
      mode: 'enforced',
      environment: 'test',
    });
    expect(result.recordRuntime).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: expect.objectContaining({
          requestedMode: 'development_open',
          effectiveMode: 'enforced',
          campaignId: 'warning-test',
          scopeStatus: 'missed',
        }),
      }),
    );
  });

  it.each([
    ['allow', 'allow', false],
    ['warn', 'allow_with_warning', false],
    ['require_approval', 'require_approval', true],
    ['block', 'block', true],
  ] as const)(
    'accepts exact owner truth-table row %s -> %s / wouldBlock=%s',
    (evaluatedDecision, effectiveDecision, wouldBlock) => {
      const result = executeOwnerResult({
        environment: {},
        owner: ({ posture, sandbox }) =>
          warningOwnerResult({
            posture,
            sandbox,
            evaluatedDecision,
            effectiveDecision,
            wouldBlock,
          }),
      });
      expect(result.returned).toBe(result.exactOwnerResult);
      expect(result.recordRuntime).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['allow', 'allow', true],
    ['allow', 'allow_with_warning', false],
    ['allow', 'require_approval', false],
    ['allow', 'block', true],
    ['warn', 'allow_with_warning', true],
    ['warn', 'allow', false],
    ['warn', 'require_approval', true],
    ['warn', 'block', true],
    ['require_approval', 'require_approval', false],
    ['require_approval', 'allow', false],
    ['require_approval', 'allow_with_warning', false],
    ['require_approval', 'block', true],
    ['block', 'block', false],
    ['block', 'allow', false],
    ['block', 'allow_with_warning', false],
    ['block', 'require_approval', true],
    ['permit', 'permit', false],
  ] as const)(
    'rejects malformed truth-table row %s -> %s / wouldBlock=%s before driver',
    (evaluatedDecision, effectiveDecision, wouldBlock) => {
      expectOwnerRejected(({ posture, sandbox }) =>
        warningOwnerResult({
          posture,
          sandbox,
          evaluatedDecision,
          effectiveDecision,
          wouldBlock,
        }),
      );
    },
  );

  it('rejects synthetic approval on an otherwise valid warning before driver execution', () => {
    expect(() =>
      executeOwnerResult({
        environment: {},
        owner: ({ posture, sandbox }) =>
          warningOwnerResult({
            posture,
            sandbox,
            includeSyntheticApproval: true,
            syntheticApproval: { kind: 'synthetic_development_approval' },
          }),
      }),
    ).toThrow('runtime gate posture relaxation not authorized');
  });

  it('rejects an own syntheticApproval field even when its value is undefined', () => {
    expectOwnerRejected(({ posture, sandbox }) =>
      warningOwnerResult({
        posture,
        sandbox,
        includeSyntheticApproval: true,
        syntheticApproval: undefined,
      }),
    );
  });

  it.each([
    ['missing runtimeAccess', () => ({}) as RuntimeExecutionPreparation],
    [
      'null runtimeAccess',
      () => ({ runtimeAccess: null }) as unknown as RuntimeExecutionPreparation,
    ],
    [
      'missing effective tool policy',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: { ...base.runtimeAccess, effectiveToolPolicy: undefined },
        }) as unknown as RuntimeExecutionPreparation,
    ],
    [
      'array effective tool policy',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: { ...base.runtimeAccess, effectiveToolPolicy: [] },
        }) as unknown as RuntimeExecutionPreparation,
    ],
    [
      'null sandbox',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: { ...base.runtimeAccess, sandbox: null },
        }) as unknown as RuntimeExecutionPreparation,
    ],
    [
      'missing evaluations',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: { ...base.runtimeAccess, evaluations: undefined },
        }) as unknown as RuntimeExecutionPreparation,
    ],
    [
      'non-array evaluations',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: { ...base.runtimeAccess, evaluations: {} },
        }) as unknown as RuntimeExecutionPreparation,
    ],
    [
      'null evaluation',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: { ...base.runtimeAccess, evaluations: [null] },
        }) as unknown as RuntimeExecutionPreparation,
    ],
    [
      'posture mismatch',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: {
            ...base.runtimeAccess,
            posture: { mode: 'enforced', environment: 'test' },
          },
        }) as RuntimeExecutionPreparation,
    ],
    [
      'null effective blocking guardrail',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: { ...base.runtimeAccess, effectiveBlockingGuardrail: null },
        }) as unknown as RuntimeExecutionPreparation,
    ],
    [
      'undefined own effective blocking guardrail',
      (base: RuntimeExecutionPreparation) =>
        ({
          ...base,
          runtimeAccess: { ...base.runtimeAccess, effectiveBlockingGuardrail: undefined },
        }) as RuntimeExecutionPreparation,
    ],
  ] as const)('rejects malformed owner material: %s', (_label, mutate) => {
    expectOwnerRejected(context => {
      const base = warningOwnerResult(context);
      return mutate(base);
    });
  });

  it.each([
    ['wrong rule', { ruleId: 'runtime.posture.unknown' }],
    ['wrong mode', { enforcementMode: 'development_open' }],
    ['wrong reason', { reason: 'runtime_posture_omitted_enforced' }],
    ['wrong target', { target: 'hook' }],
    ['wrong strength', { strength: 'hard_safety' }],
    [
      'non-allow decision',
      { evaluatedDecision: 'block', effectiveDecision: 'block', wouldBlock: true },
    ],
    ['blocking allow decision', { wouldBlock: true }],
    ['wrong scope', { scopeRefs: ['request:unexpected'] }],
    ['non-finite timestamp', { observedAt: Number.POSITIVE_INFINITY }],
    ['own synthetic field', { syntheticApproval: undefined }],
  ] as const)('rejects malformed posture attestation: %s', (_label, replacement) => {
    expectOwnerRejected(context =>
      replacePostureEvaluation(warningOwnerResult(context), replacement),
    );
  });

  it.each([
    [
      'missing posture attestation',
      (base: RuntimeExecutionPreparation) => ({
        ...base,
        runtimeAccess: {
          ...base.runtimeAccess,
          evaluations: base.runtimeAccess.evaluations.slice(1),
        },
      }),
    ],
    [
      'duplicate posture target',
      (base: RuntimeExecutionPreparation) => ({
        ...base,
        runtimeAccess: {
          ...base.runtimeAccess,
          evaluations: [base.runtimeAccess.evaluations[0], ...base.runtimeAccess.evaluations],
        },
      }),
    ],
    [
      'conflicting stable posture rule hidden under hook target',
      (base: RuntimeExecutionPreparation) => ({
        ...base,
        runtimeAccess: {
          ...base.runtimeAccess,
          evaluations: [
            ...base.runtimeAccess.evaluations,
            {
              ...base.runtimeAccess.evaluations[1],
              ruleId: 'runtime.posture.development_open_empty_allowlist',
              target: 'hook',
            },
          ],
        },
      }),
    ],
  ] as const)('rejects posture attestation cardinality/conflict: %s', (_label, mutate) => {
    expectOwnerRejected(
      context => mutate(warningOwnerResult(context)) as RuntimeExecutionPreparation,
    );
  });
});
