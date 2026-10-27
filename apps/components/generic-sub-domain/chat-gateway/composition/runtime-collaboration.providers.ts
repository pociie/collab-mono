import type { Provider } from '@nestjs/common';
import {
  dynamicWorkflowPreparationUseCases,
  type DynamicWorkflowPreparationUseCases,
  modelInteractionUseCases,
  negotiationSessionUseCases,
  type NegotiationSessionUseCases,
  qualityObservationUseCases,
  runtimeExecutionPreparationUseCases,
  type RuntimeExecutionPreparationUseCases,
} from '@collab/feature-agent-runtime/composition';
import type { RuntimeExecutionPreparation } from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import {
  SUBMIT_CONTEXT_RESPONSE,
  type SubmitContextResponse,
} from '../application/ports/inbound/context-required-use-case-ports.js';
import { routeQualityRecommendationsFor } from '@collab/feature-conversation/composition';
import {
  MERGE_DYNAMIC_WORKFLOW_CONSENSUS,
  PREPARE_COMPANION_AGENT_TURN,
  PREPARE_DYNAMIC_WORKFLOW_EXECUTION,
  PREPARE_RUNTIME_EXECUTION,
  RUN_NEGOTIATION_SESSION,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import {
  RUNTIME_MODEL_INTERACTIONS,
  type RuntimeModelInteractions,
} from '../application/ports/outbound/runtime/runtime-model-interactions.js';
import {
  RUN_QUALITY_COLLABORATION,
  type RunQualityCollaboration,
} from '../application/ports/outbound/run/run-quality-observer.js';
import {
  PROMPT_RUN_GATE_EVALUATION_RECORDER,
  type PromptRunGateEvaluationRecorder,
} from '../application/ports/outbound/run/prompt-run-gate-evaluation-recorder.js';
import {
  RUNTIME_EXECUTION_ENVIRONMENT,
  type RuntimeExecutionEnvironment,
} from '../application/ports/outbound/runtime/runtime-execution-environment.js';
import {
  CONTEXT_REQUIRED_WORKFLOW,
  DYNAMIC_WORKFLOW_PREPARATION_COMPOSITION,
  NEGOTIATION_SESSION_COMPOSITION,
  RUNTIME_EXECUTION_PREPARATION_COMPOSITION,
  OPEN_RUNTIME_ROUTE_SESSION,
  CLOSE_RUNTIME_ROUTE_SESSION,
} from './chat-gateway.tokens.js';
import { MastraContextRequiredWorkflow } from '../adapters/outbound/hitl/mastra-context-required-workflow.js';
import type { ContextRequiredWorkflow } from '../application/ports/outbound/hitl/context-required-workflow.js';
import { ContextRequiredResponseSubmission } from '../application/use-cases/chat-prompt/pre-execution/context-required-response-submission.js';
import {
  createChatGatewayTestAgentRuntimeDriver,
  createChatGatewayTestWorkflowAIClient,
} from '../adapters/outbound/model/server-ai-clients.js';
import { chatGatewayTestRuntimeEnabled } from './chat-gateway-test-runtime.js';
import {
  GATE_ENFORCEMENT_POSTURE_MAPPER,
  type GatewayGatePostureMapper,
} from './gate-enforcement.providers.js';

export function createChatGatewayRuntimeExecutionPreparationUseCases(): RuntimeExecutionPreparationUseCases {
  const testRuntimeEnabled = chatGatewayTestRuntimeEnabled(process.env);
  return runtimeExecutionPreparationUseCases(
    testRuntimeEnabled
      ? {
          runtimeModelAdapterCollaborators: {
            workflowAIClientFactory: {
              create(input) {
                return {
                  ok: true,
                  config: {
                    providerId: input.preferredProviderId ?? 'test-runtime',
                    providerKind: 'openai',
                    model: input.preferredModel ?? 'test-runtime-model',
                    connection: { method: 'cli', authenticated: true },
                  },
                  client: createChatGatewayTestWorkflowAIClient(),
                };
              },
            },
            agentRuntimeDriverFactoryDependencies: {
              modelResolver: {
                resolve(input) {
                  return {
                    ok: true,
                    config: {
                      providerId: input.preferredProviderId ?? 'test-runtime',
                      providerKind: 'openai',
                      model: input.preferredModel ?? 'test-runtime-model',
                      connection: { method: 'cli', authenticated: true },
                    },
                  };
                },
              },
              executionSelector: {
                select(input) {
                  return {
                    surface: 'local_cli',
                    modelProviderId: input.config.providerId,
                    model: input.config.model,
                    fallbackSurfaces: [],
                    reason: 'CHAT_GATEWAY_TEST_RUNTIME enabled',
                  };
                },
              },
              driverBuilder: {
                build() {
                  return { ok: true, driver: createChatGatewayTestAgentRuntimeDriver() };
                },
              },
            },
          },
        }
      : undefined,
  );
}

export const RUNTIME_COLLABORATION_PROVIDERS: Provider[] = [
  {
    provide: CONTEXT_REQUIRED_WORKFLOW,
    useFactory: (): ContextRequiredWorkflow => new MastraContextRequiredWorkflow(),
  },
  {
    provide: SUBMIT_CONTEXT_RESPONSE,
    useFactory: (workflow: ContextRequiredWorkflow): SubmitContextResponse =>
      new ContextRequiredResponseSubmission(workflow),
    inject: [CONTEXT_REQUIRED_WORKFLOW],
  },
  {
    provide: RUNTIME_EXECUTION_PREPARATION_COMPOSITION,
    useFactory: (): RuntimeExecutionPreparationUseCases =>
      createChatGatewayRuntimeExecutionPreparationUseCases(),
  },
  {
    provide: DYNAMIC_WORKFLOW_PREPARATION_COMPOSITION,
    useFactory: (): DynamicWorkflowPreparationUseCases => dynamicWorkflowPreparationUseCases(),
  },
  {
    provide: NEGOTIATION_SESSION_COMPOSITION,
    useFactory: (): NegotiationSessionUseCases => negotiationSessionUseCases(),
  },
  {
    provide: PREPARE_RUNTIME_EXECUTION,
    useFactory: (
      composition: RuntimeExecutionPreparationUseCases,
      postureMapper: GatewayGatePostureMapper,
      recorder: PromptRunGateEvaluationRecorder,
      runtimeEnvironment: RuntimeExecutionEnvironment,
    ): RuntimeExecutionPreparationUseCases['prepareRuntimeExecution'] => ({
      conduct(input) {
        const configuredSurface = runtimeEnvironment.configuredSurface();
        const rawSandbox = runtimeEnvironment.filesystemSandboxFor({
          workspacePath: input.workspacePath,
          toolPolicy: input.toolPolicy,
          executionSurface: configuredSurface,
        });
        const mapping = postureMapper.map({
          ownerModule: 'agent-runtime',
          requestRefId: input.requestRefId,
          workspaceRoot: rawSandbox.workspaceRoot,
        });
        const preparation = composition.prepareRuntimeExecution.conduct({
          ...input,
          runtimeAccess: {
            posture: mapping.runtimePosture,
            ...(rawSandbox.workspaceRoot === undefined
              ? {}
              : { workspaceRoot: rawSandbox.workspaceRoot }),
            ...(rawSandbox.artifactRoot === undefined
              ? {}
              : { artifactRoot: rawSandbox.artifactRoot }),
            ...(rawSandbox.sessionRoot === undefined
              ? {}
              : { sessionRoot: rawSandbox.sessionRoot }),
            ...(rawSandbox.tempRoot === undefined ? {} : { tempRoot: rawSandbox.tempRoot }),
            surface: rawSandbox.execution.surface,
          },
        });
        assertRuntimeStrictParity({
          preparation,
          expectedPosture: mapping.runtimePosture,
        });
        recorder.recordRuntime({
          scope: mapping.scope,
          runId: input.runId,
          evaluation: {
            posture: preparation.runtimeAccess.posture.mode,
            rules: preparation.runtimeAccess.evaluations.map(evaluation => ({
              ruleId: evaluation.ruleId,
              target: evaluation.target,
              strength: evaluation.strength,
              evaluatedDecision: evaluation.evaluatedDecision,
              effectiveDecision: evaluation.effectiveDecision,
              wouldBlock: evaluation.wouldBlock,
              observedAt: evaluation.observedAt,
            })),
          },
        });
        return preparation;
      },
    }),
    inject: [
      RUNTIME_EXECUTION_PREPARATION_COMPOSITION,
      GATE_ENFORCEMENT_POSTURE_MAPPER,
      PROMPT_RUN_GATE_EVALUATION_RECORDER,
      RUNTIME_EXECUTION_ENVIRONMENT,
    ],
  },
  {
    provide: OPEN_RUNTIME_ROUTE_SESSION,
    useFactory: (composition: RuntimeExecutionPreparationUseCases) =>
      composition.openRuntimeRouteSession,
    inject: [RUNTIME_EXECUTION_PREPARATION_COMPOSITION],
  },
  {
    provide: CLOSE_RUNTIME_ROUTE_SESSION,
    useFactory: (composition: RuntimeExecutionPreparationUseCases) =>
      composition.closeRuntimeRouteSession,
    inject: [RUNTIME_EXECUTION_PREPARATION_COMPOSITION],
  },
  {
    provide: PREPARE_COMPANION_AGENT_TURN,
    useFactory: (composition: DynamicWorkflowPreparationUseCases) =>
      composition.prepareCompanionAgentTurn,
    inject: [DYNAMIC_WORKFLOW_PREPARATION_COMPOSITION],
  },
  {
    provide: PREPARE_DYNAMIC_WORKFLOW_EXECUTION,
    useFactory: (composition: DynamicWorkflowPreparationUseCases) =>
      composition.prepareDynamicWorkflowExecution,
    inject: [DYNAMIC_WORKFLOW_PREPARATION_COMPOSITION],
  },
  {
    provide: MERGE_DYNAMIC_WORKFLOW_CONSENSUS,
    useFactory: (composition: DynamicWorkflowPreparationUseCases) =>
      composition.mergeDynamicWorkflowConsensus,
    inject: [DYNAMIC_WORKFLOW_PREPARATION_COMPOSITION],
  },
  {
    provide: RUN_NEGOTIATION_SESSION,
    useFactory: (composition: NegotiationSessionUseCases) => composition.runNegotiationSession,
    inject: [NEGOTIATION_SESSION_COMPOSITION],
  },
  {
    provide: RUNTIME_MODEL_INTERACTIONS,
    useFactory: (): RuntimeModelInteractions => ({
      prepare(input) {
        return modelInteractionUseCases({
          workflowClient: input.workflowClient,
          contextReviewer: input.contextReviewer,
        });
      },
    }),
  },
  {
    provide: RUN_QUALITY_COLLABORATION,
    useFactory: (): RunQualityCollaboration => ({
      ...qualityObservationUseCases(),
      recommendRoutes: {
        conduct(input) {
          return routeQualityRecommendationsFor(input.observations);
        },
      },
    }),
  },
];

function assertRuntimeStrictParity(input: {
  readonly preparation: RuntimeExecutionPreparation;
  readonly expectedPosture: RuntimeExecutionPreparation['runtimeAccess']['posture'];
}): void {
  const access = input.preparation?.runtimeAccess;
  if (
    !nonNullRecord(access) ||
    !nonNullRecord(access.effectiveToolPolicy) ||
    !nonNullRecord(access.sandbox) ||
    !Array.isArray(access.evaluations) ||
    !sameValue(access.posture, input.expectedPosture) ||
    !validEffectiveBlockingGuardrail(access) ||
    access.evaluations.some(
      evaluation =>
        !nonNullRecord(evaluation) ||
        !ownerDecisionTruthTable(evaluation) ||
        Object.prototype.hasOwnProperty.call(evaluation, 'syntheticApproval'),
    ) ||
    !exactPostureAttestation(access.evaluations, input.expectedPosture)
  ) {
    throw new Error('runtime gate posture relaxation not authorized');
  }
}

function nonNullRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function ownerDecisionTruthTable(input: Record<string, unknown>): boolean {
  if (typeof input.wouldBlock !== 'boolean') return false;
  if (input.evaluatedDecision === 'allow') {
    return input.effectiveDecision === 'allow' && !input.wouldBlock;
  }
  if (input.evaluatedDecision === 'warn') {
    return input.effectiveDecision === 'allow_with_warning' && !input.wouldBlock;
  }
  if (input.evaluatedDecision === 'require_approval') {
    return input.effectiveDecision === 'require_approval' && input.wouldBlock;
  }
  if (input.evaluatedDecision === 'block') {
    return input.effectiveDecision === 'block' && input.wouldBlock;
  }
  return false;
}

const POSTURE_RULE_IDS = new Set([
  'runtime.posture.enforced',
  'runtime.posture.development_open_empty_allowlist',
]);

function exactPostureAttestation(
  evaluations: readonly unknown[],
  expectedPosture: RuntimeExecutionPreparation['runtimeAccess']['posture'],
): boolean {
  const candidates = evaluations.filter(
    evaluation =>
      nonNullRecord(evaluation) &&
      (evaluation.target === 'posture' ||
        (typeof evaluation.ruleId === 'string' && POSTURE_RULE_IDS.has(evaluation.ruleId))),
  );
  if (candidates.length !== 1) return false;
  const attestation = candidates[0];
  if (!nonNullRecord(attestation)) return false;
  const enforced = expectedPosture.mode === 'enforced';
  const expectedScopeRefs = enforced ? [] : expectedPosture.activation.scopeRefs;
  return (
    attestation.ruleId ===
      (enforced
        ? 'runtime.posture.enforced'
        : 'runtime.posture.development_open_empty_allowlist') &&
    attestation.target === 'posture' &&
    attestation.strength === 'development_gate' &&
    attestation.enforcementMode === expectedPosture.mode &&
    attestation.evaluatedDecision === 'allow' &&
    attestation.effectiveDecision === 'allow' &&
    attestation.wouldBlock === false &&
    attestation.reason ===
      (enforced
        ? 'runtime_posture_explicit_enforced'
        : 'runtime_posture_development_open_empty_allowlist') &&
    sameValue(attestation.scopeRefs, expectedScopeRefs) &&
    typeof attestation.observedAt === 'number' &&
    Number.isFinite(attestation.observedAt)
  );
}

function validEffectiveBlockingGuardrail(access: Record<string, unknown>): boolean {
  return (
    !Object.prototype.hasOwnProperty.call(access, 'effectiveBlockingGuardrail') ||
    nonNullRecord(access.effectiveBlockingGuardrail)
  );
}

function sameValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((value, index) => sameValue(value, right[index]))
    );
  }
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') {
    return false;
  }
  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const keys = Object.keys(leftRecord).filter(key => leftRecord[key] !== undefined);
  const rightKeys = Object.keys(rightRecord).filter(key => rightRecord[key] !== undefined);
  return (
    keys.length === rightKeys.length &&
    keys.every(
      key =>
        Object.prototype.hasOwnProperty.call(rightRecord, key) &&
        sameValue(leftRecord[key], rightRecord[key]),
    )
  );
}
