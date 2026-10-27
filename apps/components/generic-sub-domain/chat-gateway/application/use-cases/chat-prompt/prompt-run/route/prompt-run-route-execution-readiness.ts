import type { ModelAuthEntry } from '../../../../../domain/prompt-run/index.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { RuntimeExecutionEnvironment } from '../../../../ports/outbound/runtime/runtime-execution-environment.js';
import { PromptRunRouteExecutionHandoff } from './prompt-run-route-execution-handoff.js';
import type { PromptRunRouteExecutionHandoffInput } from './prompt-run-route-execution-handoff-types.js';
import {
  type PromptRunRuntimeExecutionReadinessInput,
  type PromptRunRuntimeExecutionReadinessSnapshot,
  PromptRunRuntimeExecutionReadiness,
} from '../runtime/prompt-run-runtime-execution-readiness.js';

type CreateRouteExecutionHandoff = (
  input: PromptRunRouteExecutionHandoffInput,
) => PromptRunRouteExecutionHandoff;

export interface PromptRunRuntimeExecutionPreparer {
  prepare(
    input: PromptRunRuntimeExecutionReadinessInput,
  ): PromptRunRuntimeExecutionReadinessSnapshot;
}

export interface PromptRunRouteExecutionReadinessInput {
  readonly client: PromptRunRouteExecutionHandoffInput['client'];
  readonly request: PromptRunRouteExecutionHandoffInput['request'];
  readonly requestRef: PromptRunRouteExecutionHandoffInput['requestRef'];
  readonly taskRef?: PromptRunRouteExecutionHandoffInput['taskRef'];
  readonly orchestratorRun: PromptRunRouteExecutionHandoffInput['orchestratorRun'];
  readonly primaryFlowId: PromptRunRouteExecutionHandoffInput['primaryFlowId'];
  readonly contextRefs: PromptRunRouteExecutionHandoffInput['contextRefs'];
  readonly workspacePath?: PromptRunRouteExecutionHandoffInput['workspacePath'];
  readonly agentRuntimeProfile?: PromptRunRouteExecutionHandoffInput['agentRuntimeProfile'];
  readonly runtimeClaim: PromptRunRouteExecutionHandoffInput['runtimeClaim'];
  readonly teamSettings: PromptRunRouteExecutionHandoffInput['teamSettings'];
  readonly handoffFlow?: PromptRunRouteExecutionHandoffInput['handoffFlow'];
  readonly continuationState?: PromptRunRouteExecutionHandoffInput['continuationState'];
  readonly handoffReloadPlan?: PromptRunRouteExecutionHandoffInput['handoffReloadPlan'];
  readonly runtimeKnowledgeEvidence?: PromptRunRouteExecutionHandoffInput['runtimeKnowledgeEvidence'];
  readonly routeWorkflowExpectation: PromptRunRouteExecutionHandoffInput['routeWorkflowExpectation'];
  readonly executionScope: PromptRunRouteExecutionHandoffInput['executionScope'];
  readonly evaluateSufficiency: PromptRunRouteExecutionHandoffInput['evaluateSufficiency'];
  readonly generateAgentReply: PromptRunRouteExecutionHandoffInput['generateAgentReply'];
  readonly generateStructuredOutput: PromptRunRouteExecutionHandoffInput['generateStructuredOutput'];
  readonly promptRunLookup: PromptRunRouteExecutionHandoffInput['promptRunLookup'];
  readonly routeControl: PromptRunRouteExecutionHandoffInput['routeControl'];
  readonly routeExecutionAuthority: PromptRunRouteExecutionHandoffInput['routeExecutionAuthority'];
  readonly modelAuth: readonly ModelAuthEntry[];
  readonly runtimeRouteSession: RuntimeRouteSession;
}

export class PromptRunRouteExecutionReadiness {
  private constructor(
    private readonly context: {
      readonly runtimeReadiness: PromptRunRuntimeExecutionPreparer;
      readonly createHandoff: CreateRouteExecutionHandoff;
    },
  ) {}

  static from(input: {
    readonly runtimeExecutionEnvironment: RuntimeExecutionEnvironment;
    readonly runtimeReadiness?: PromptRunRuntimeExecutionPreparer;
    readonly createHandoff?: CreateRouteExecutionHandoff;
  }): PromptRunRouteExecutionReadiness {
    return new PromptRunRouteExecutionReadiness({
      runtimeReadiness:
        input.runtimeReadiness ??
        PromptRunRuntimeExecutionReadiness.from({
          runtimeExecutionEnvironment: input.runtimeExecutionEnvironment,
        }),
      createHandoff: input.createHandoff ?? PromptRunRouteExecutionHandoff.from,
    });
  }

  prepare(input: PromptRunRouteExecutionReadinessInput): PromptRunRouteExecutionHandoff {
    const runtimeReadiness = this.context.runtimeReadiness.prepare({
      providerId: input.request.providerId,
      modelAuth: input.modelAuth,
      workspacePath: input.workspacePath,
      attachments: input.request.attachments,
    });
    const { modelAuth: _modelAuth, ...handoffInput } = input;

    return this.context.createHandoff({
      ...handoffInput,
      ...runtimeReadiness,
    });
  }
}
