import type { FactoryProvider } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { InMemoryPromptRunGateEvaluationRecorderService } from '../adapters/outbound/memory/in-memory-prompt-run-gate-evaluation-recorder.service.js';
import { LocalRuntimeExecutionEnvironmentService } from '../adapters/outbound/runtime/local-runtime-execution-environment.service.js';
import { ChatPromptClientPublisherService } from '../adapters/outbound/socket/chat-prompt-client-publisher.service.js';
import {
  ROUTE_INSTRUCTION_REQUEST,
  type RouteInstructionRequest,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  PREPARE_RUNTIME_EXECUTION,
  type RuntimeExecutionPreparation,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunGateEvaluationRecorder } from '../application/ports/outbound/run/prompt-run-gate-evaluation-recorder.js';
import { CONVERSATION_MODULE_PROVIDERS } from './conversation-module.providers.js';
import {
  GatewayGateEnforcementConfigurationAdapter,
  type GatewayGateConfigurationEnvironment,
} from './gate-enforcement-configuration.js';
import { createGatewayGatePostureMapper } from './gate-enforcement.providers.js';
import {
  createChatGatewayRuntimeExecutionPreparationUseCases,
  RUNTIME_COLLABORATION_PROVIDERS,
} from './runtime-collaboration.providers.js';

const WORKSPACE = '/workspace/project';
const REQUEST_ID = 'req-rollback';

interface FreshGatewayProcess {
  readonly route: RouteInstructionRequest;
  readonly prepareRuntime: {
    conduct(input: Record<string, unknown>): RuntimeExecutionPreparation;
  };
  readonly runtimeComposition: ReturnType<
    typeof createChatGatewayRuntimeExecutionPreparationUseCases
  >;
  readonly recorder: InMemoryPromptRunGateEvaluationRecorderService;
  readonly ownerResults: RuntimeExecutionPreparation[];
}

interface PrivateRecorderView {
  readonly records: Map<
    string,
    {
      readonly configuration: {
        readonly requestedMode: string;
        readonly effectiveMode: string;
        readonly campaignId?: string;
      };
      readonly conversation?: unknown;
      readonly runtime?: unknown;
    }
  >;
}

function campaignEnvironment(now: number): GatewayGateConfigurationEnvironment {
  return {
    COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
    COLLAB_GATE_ENVIRONMENT: 'test',
    COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify({
      campaignId: 'campaign-rollback-proof',
      enforcementMode: 'development_open',
      environment: 'test',
      activationScopes: [`request:${REQUEST_ID}`, `workspace:${WORKSPACE}`],
      allowedModules: ['conversation', 'agent-runtime'],
      allowedCapabilities: ['route-runtime-posture'],
      deniedCapabilities: ['public-contract-change'],
      allowedPathPrefixes: ['/workspace'],
      externalActions: 'deny',
      publicContractChanges: 'deny',
      workerBudget: 1,
      retryBudget: 1,
      owner: 'rollback-proof-owner',
      reason: 'fresh-process rollback integration proof',
      expiresAt: new Date(now + 60_000).toISOString(),
      rollbackPath: 'rollback://fresh-process',
    }),
    NODE_ENV: 'test',
  };
}

function freshProcess(
  environment: GatewayGateConfigurationEnvironment,
  now: number,
  ownerWarning = false,
): FreshGatewayProcess {
  const clock = () => new Date(now);
  const configuration = new GatewayGateEnforcementConfigurationAdapter(
    environment,
    clock,
  ).resolve();
  const mapper = createGatewayGatePostureMapper(configuration, clock);
  const recorder = new InMemoryPromptRunGateEvaluationRecorderService();
  const routeProvider = CONVERSATION_MODULE_PROVIDERS.find(
    entry =>
      typeof entry === 'object' &&
      'provide' in entry &&
      entry.provide === ROUTE_INSTRUCTION_REQUEST,
  ) as FactoryProvider;
  const runtimeProvider = RUNTIME_COLLABORATION_PROVIDERS.find(
    entry =>
      typeof entry === 'object' &&
      'provide' in entry &&
      entry.provide === PREPARE_RUNTIME_EXECUTION,
  ) as FactoryProvider;
  const runtimeComposition = createChatGatewayRuntimeExecutionPreparationUseCases();
  const ownerResults: RuntimeExecutionPreparation[] = [];
  const ownerComposition = {
    prepareRuntimeExecution: {
      conduct(input: Parameters<typeof runtimeComposition.prepareRuntimeExecution.conduct>[0]) {
        const strict = runtimeComposition.prepareRuntimeExecution.conduct(input);
        const ownerResult = ownerWarning ? withOwnerWarning(strict) : strict;
        ownerResults.push(ownerResult);
        return ownerResult;
      },
    },
  };
  const runtimeEnvironment = new LocalRuntimeExecutionEnvironmentService({
    collabRoot: () => WORKSPACE,
    cwd: () => WORKSPACE,
  });

  return {
    route: routeProvider.useFactory(mapper, recorder as PromptRunGateEvaluationRecorder),
    prepareRuntime: runtimeProvider.useFactory(
      ownerComposition,
      mapper,
      recorder as PromptRunGateEvaluationRecorder,
      runtimeEnvironment,
    ),
    runtimeComposition,
    recorder,
    ownerResults,
  };
}

function withOwnerWarning(preparation: RuntimeExecutionPreparation): RuntimeExecutionPreparation {
  const posture = preparation.runtimeAccess.posture;
  const scopeRefs = posture.mode === 'development_open' ? posture.activation.scopeRefs : [];
  const observedAt = preparation.runtimeAccess.evaluations[0]?.observedAt ?? Date.now();
  return Object.freeze({
    ...preparation,
    runtimeAccess: Object.freeze({
      ...preparation.runtimeAccess,
      evaluations: Object.freeze([
        ...preparation.runtimeAccess.evaluations,
        Object.freeze({
          ruleId: 'runtime.hook.rollbackWarning',
          target: 'hook' as const,
          strength: 'hard_safety' as const,
          enforcementMode: posture.mode,
          evaluatedDecision: 'warn' as const,
          effectiveDecision: 'allow_with_warning' as const,
          wouldBlock: false,
          reason: 'runtime_guardrail_decision_preserved',
          scopeRefs,
          observedAt,
        }),
      ]),
    }),
  });
}

function recordsOf(process: FreshGatewayProcess): PrivateRecorderView['records'] {
  return (process.recorder as unknown as PrivateRecorderView).records;
}

const deterministicInput = {
  content: '현재 상태를 알려줘',
  requestRefId: REQUEST_ID,
  workspacePath: WORKSPACE,
  hasWriteAccess: false,
};

const structuredInput = {
  ...deterministicInput,
  structuredJudgement: {
    primaryIntent: 'inspect_status' as const,
    workflowTopology: 'direct' as const,
    actionAuthority: 'read_only' as const,
    complexity: 'simple' as const,
    risk: 'low' as const,
    needsHumanDecision: false,
    needsMoreContext: false,
    selectedAgentIds: [],
    requiredCapabilities: [],
    requiredContextKinds: [],
    recommendedModelTier: 'default' as const,
    confidence: 0.95,
    reasoning: 'fixed structured rollback decision',
  },
};

function executeRuntime(process: FreshGatewayProcess): RuntimeExecutionPreparation {
  const runtimeRouteSession = process.runtimeComposition.openRuntimeRouteSession.open();
  try {
    return process.prepareRuntime.conduct({
      id: 'prep-rollback',
      requestRefId: REQUEST_ID,
      runId: 'run-rollback',
      manifestId: 'manifest-rollback',
      route: 'model_response',
      workspacePath: WORKSPACE,
      content: 'private rollback prompt',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'flow-rollback',
      agentSource: 'dynamic-fallback',
      toolPolicy: {
        workspaceEdit: 'disabled',
        providerNativeTools: 'disabled',
      },
      runtimeRouteSession,
    });
  } finally {
    process.runtimeComposition.closeRuntimeRouteSession.close(runtimeRouteSession);
  }
}

function publicEventBytes(route: ReturnType<RouteInstructionRequest['conduct']>): string {
  const calls: unknown[][] = [];
  const client = {
    emit(event: string, payload: unknown) {
      calls.push([event, payload]);
    },
  };
  new ChatPromptClientPublisherService().traceEvent(client, {
    event: {
      type: 'route_workflow_expectation',
      route: route.route,
      routeContract: route.routeContract,
    },
    requestRef: route.requestRef,
    taskRef: { id: 'task-rollback', status: 'pending' },
  });
  return JSON.stringify(calls);
}

function stableRuntimeOwnerProjection(preparation: RuntimeExecutionPreparation) {
  return {
    posture: preparation.runtimeAccess.posture,
    effectiveToolPolicy: preparation.runtimeAccess.effectiveToolPolicy,
    sandbox: preparation.runtimeAccess.sandbox,
    evaluations: preparation.runtimeAccess.evaluations.map(evaluation => ({
      ruleId: evaluation.ruleId,
      target: evaluation.target,
      strength: evaluation.strength,
      evaluatedDecision: evaluation.evaluatedDecision,
      effectiveDecision: evaluation.effectiveDecision,
      wouldBlock: evaluation.wouldBlock,
      syntheticApproval: evaluation.syntheticApproval,
    })),
    blockingGuardrail: preparation.runtimeAccess.blockingGuardrail,
    effectiveBlockingGuardrail: preparation.runtimeAccess.effectiveBlockingGuardrail,
  };
}

function runtimeCapabilityProjection(preparation: RuntimeExecutionPreparation) {
  return {
    effectiveToolPolicy: preparation.runtimeAccess.effectiveToolPolicy,
    sandbox: preparation.runtimeAccess.sandbox,
    decisions: preparation.runtimeAccess.evaluations.map(evaluation => ({
      target: evaluation.target,
      evaluatedDecision: evaluation.evaluatedDecision,
      effectiveDecision: evaluation.effectiveDecision,
      wouldBlock: evaluation.wouldBlock,
      syntheticApproval: evaluation.syntheticApproval,
    })),
    blockingGuardrail: preparation.runtimeAccess.blockingGuardrail,
    effectiveBlockingGuardrail: preparation.runtimeAccess.effectiveBlockingGuardrail,
  };
}

describe('Gateway gate enforcement fresh-process rollback', () => {
  it('returns mapped development-open work to clean and explicit enforced owner behavior', () => {
    const now = Date.now();
    const strictBaseline = freshProcess({}, now);
    expect(recordsOf(strictBaseline).size).toBe(0);
    const strictDeterministic = strictBaseline.route.conduct(deterministicInput);
    const strictStructured = strictBaseline.route.conduct(structuredInput);
    const strictRuntime = executeRuntime(strictBaseline);

    const mapped = freshProcess(campaignEnvironment(now), now);
    expect(recordsOf(mapped).size).toBe(0);
    const mappedDeterministic = mapped.route.conduct(deterministicInput);
    const mappedStructured = mapped.route.conduct(structuredInput);
    const mappedRuntime = executeRuntime(mapped);

    const cleanRestart = freshProcess({}, now);
    expect(recordsOf(cleanRestart).size).toBe(0);
    const cleanDeterministic = cleanRestart.route.conduct(deterministicInput);
    const cleanStructured = cleanRestart.route.conduct(structuredInput);
    const cleanRuntime = executeRuntime(cleanRestart);

    const explicitEnforced = freshProcess(
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'enforced',
        COLLAB_GATE_ENVIRONMENT: 'production',
      },
      now,
    );
    expect(recordsOf(explicitEnforced).size).toBe(0);
    const explicitDeterministic = explicitEnforced.route.conduct(deterministicInput);
    const explicitStructured = explicitEnforced.route.conduct(structuredInput);
    const explicitRuntime = executeRuntime(explicitEnforced);

    for (const observed of [mappedDeterministic, cleanDeterministic, explicitDeterministic]) {
      expect(observed).toEqual(strictDeterministic);
      expect(publicEventBytes(observed)).toBe(publicEventBytes(strictDeterministic));
    }
    for (const observed of [mappedStructured, cleanStructured, explicitStructured]) {
      expect(observed).toEqual(strictStructured);
      expect(publicEventBytes(observed)).toBe(publicEventBytes(strictStructured));
    }

    expect(stableRuntimeOwnerProjection(cleanRuntime)).toEqual(
      stableRuntimeOwnerProjection(strictRuntime),
    );
    expect(stableRuntimeOwnerProjection(explicitRuntime)).toEqual(
      stableRuntimeOwnerProjection(strictRuntime),
    );
    expect(runtimeCapabilityProjection(mappedRuntime)).toEqual(
      runtimeCapabilityProjection(strictRuntime),
    );
    expect(mappedRuntime.runtimeAccess.posture).toMatchObject({
      mode: 'development_open',
      activation: { campaignId: 'campaign-rollback-proof' },
    });
    expect(
      mappedRuntime.runtimeAccess.evaluations.every(
        evaluation =>
          evaluation.evaluatedDecision === evaluation.effectiveDecision &&
          evaluation.syntheticApproval === undefined,
      ),
    ).toBe(true);
    expect(mappedRuntime.runtimeAccess.effectiveToolPolicy).toMatchObject({
      workspaceEdit: 'disabled',
      providerNativeTools: 'disabled',
    });

    const mappedRecord = recordsOf(mapped).get(REQUEST_ID);
    expect(mappedRecord).toMatchObject({
      configuration: {
        requestedMode: 'development_open',
        effectiveMode: 'development_open',
        campaignId: 'campaign-rollback-proof',
      },
      conversation: expect.any(Object),
      runtime: expect.any(Object),
    });
    for (const process of [strictBaseline, cleanRestart, explicitEnforced]) {
      expect(recordsOf(process).get(REQUEST_ID)).toMatchObject({
        configuration: {
          requestedMode: 'enforced',
          effectiveMode: 'enforced',
        },
        conversation: expect.any(Object),
        runtime: expect.any(Object),
      });
      expect(JSON.stringify([...recordsOf(process).values()])).not.toContain(
        'campaign-rollback-proof',
      );
    }

    for (const bytes of [
      publicEventBytes(mappedDeterministic),
      publicEventBytes(mappedStructured),
    ]) {
      expect(bytes).not.toMatch(
        /campaign|evaluation|scopeStatus|requestedMode|effectiveMode|COLLAB_GATE/,
      );
    }
  });

  it('preserves owner warnings across mapped, fresh clean, and fresh explicit rollback processes', () => {
    const now = Date.now();
    const mapped = freshProcess(campaignEnvironment(now), now, true);
    expect(recordsOf(mapped).size).toBe(0);
    const mappedRuntime = executeRuntime(mapped);
    expect(mappedRuntime).toBe(mapped.ownerResults.at(-1));

    const cleanRestart = freshProcess({}, now, true);
    expect(recordsOf(cleanRestart).size).toBe(0);
    const cleanRuntime = executeRuntime(cleanRestart);
    expect(cleanRuntime).toBe(cleanRestart.ownerResults.at(-1));

    const explicitEnforced = freshProcess(
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'enforced',
        COLLAB_GATE_ENVIRONMENT: 'production',
      },
      now,
      true,
    );
    expect(recordsOf(explicitEnforced).size).toBe(0);
    const explicitRuntime = executeRuntime(explicitEnforced);
    expect(explicitRuntime).toBe(explicitEnforced.ownerResults.at(-1));

    for (const preparation of [mappedRuntime, cleanRuntime, explicitRuntime]) {
      expect(preparation.runtimeAccess.evaluations).toContainEqual(
        expect.objectContaining({
          evaluatedDecision: 'warn',
          effectiveDecision: 'allow_with_warning',
          wouldBlock: false,
        }),
      );
    }
    expect(stableRuntimeOwnerProjection(cleanRuntime)).toEqual(
      stableRuntimeOwnerProjection(explicitRuntime),
    );
    expect(runtimeCapabilityProjection(mappedRuntime)).toEqual(
      runtimeCapabilityProjection(cleanRuntime),
    );
    expect(JSON.stringify([...recordsOf(mapped).values()])).toContain('allow_with_warning');
    for (const process of [cleanRestart, explicitEnforced]) {
      const privateEvidence = JSON.stringify([...recordsOf(process).values()]);
      expect(privateEvidence).toContain('allow_with_warning');
      expect(privateEvidence).not.toContain('campaign-rollback-proof');
    }
  });
});
