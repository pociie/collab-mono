import type { Provider } from '@nestjs/common';
import { DaprClient } from '@dapr/dapr';
import {
  composeConversationModule,
  conversationEventPublishers,
  conversationShareSessionStores,
  conversationWorkflowRegistries,
  instructionRoutingUseCases,
} from '@collab/feature-conversation/composition';
import type {
  CloseDiscussion,
  ConfirmExecutionPlan,
  DecideConversationPurpose,
  HaltExecution,
  OpenChatSession,
  PublishMessage,
  ReceiveInstruction,
  SubmitAdjustment,
  RouteInstructionRequest,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import type {
  AdjustmentResponse,
  WorkflowDefinition,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  DECIDE_CONVERSATION_PURPOSE,
  ROUTE_INSTRUCTION_REQUEST,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import { GatewayOrchestratedInstructionProcessorService } from '../adapters/outbound/conversation/gateway-orchestrated-instruction-processor.service.js';
import {
  PROMPT_RUN_GATE_EVALUATION_RECORDER,
  type PromptRunGateEvaluationRecorder,
} from '../application/ports/outbound/run/prompt-run-gate-evaluation-recorder.js';
import {
  CHAT_COMPOSITION,
  CHAT_EVENT_PUBLISHER,
  CHAT_STATE_INSTRUCTION_PROCESSOR,
  CHAT_SHARE_SESSION_STORE,
  CHAT_WORKFLOW_REGISTRY,
  DAPR_CLIENT,
} from './chat-gateway.tokens.js';
import {
  GATE_ENFORCEMENT_POSTURE_MAPPER,
  type GatewayGatePostureMapper,
} from './gate-enforcement.providers.js';

export interface ChatComposition {
  readonly openChatSession: OpenChatSession;
  readonly publishMessage: PublishMessage;
  readonly receiveInstruction: ReceiveInstruction;
  readonly haltExecution: HaltExecution;
  readonly confirmExecutionPlan: ConfirmExecutionPlan;
  readonly submitAdjustment: SubmitAdjustment;
  readonly closeDiscussion: CloseDiscussion;
}

interface ChatInstructionProcessor {
  conductSingle(...args: unknown[]): void;
  conductPlan(...args: unknown[]): void;
  halt(executionId: string): void;
}

interface ChatWorkflowRegistry {
  findDefinition(workflowId: string): WorkflowDefinition | undefined;
}

interface ChatShareSessionRecorder {
  recordFeedback(input: {
    readonly adjustmentRequestId: string;
    readonly response: AdjustmentResponse;
    readonly responderId: string;
  }): void;
}

interface ChatEventPublisher {
  publish(event: { readonly kind: string }): void;
}

export const CONVERSATION_MODULE_PROVIDERS: Provider[] = [
  { provide: DAPR_CLIENT, useFactory: () => new DaprClient() },
  {
    provide: CHAT_EVENT_PUBLISHER,
    useFactory: (dapr: DaprClient) => conversationEventPublishers().dapr(dapr),
    inject: [DAPR_CLIENT],
  },
  {
    provide: CHAT_SHARE_SESSION_STORE,
    useFactory: () => conversationShareSessionStores().inMemory(),
  },
  {
    provide: CHAT_WORKFLOW_REGISTRY,
    useFactory: () => conversationWorkflowRegistries().goal([]),
  },
  {
    provide: CHAT_STATE_INSTRUCTION_PROCESSOR,
    useClass: GatewayOrchestratedInstructionProcessorService,
  },
  {
    provide: DECIDE_CONVERSATION_PURPOSE,
    useFactory: (): DecideConversationPurpose =>
      instructionRoutingUseCases().decideConversationPurpose,
  },
  {
    provide: ROUTE_INSTRUCTION_REQUEST,
    useFactory: (
      postureMapper: GatewayGatePostureMapper,
      recorder: PromptRunGateEvaluationRecorder,
    ): RouteInstructionRequest => ({
      conduct(input) {
        const mapping = postureMapper.map({
          ownerModule: 'conversation',
          requestRefId: input.requestRefId,
          workspaceRoot: input.workspacePath,
        });
        const result = instructionRoutingUseCases({
          routeGovernancePosture: mapping.conversationPosture,
        }).governedRouteInstructionRequest.conduct(input);
        const governance = result.routeGovernance;
        if (
          governance.wouldBlock ||
          governance.evaluatedDecision.disposition !== governance.effectiveDecision.disposition ||
          governance.evaluatedDecision.authority !== governance.effectiveDecision.authority ||
          governance.ruleEvaluations.some(
            rule => rule.wouldBlock || rule.evaluatedDecision !== rule.effectiveDecision,
          )
        ) {
          throw new Error('conversation gate posture relaxation not authorized');
        }
        recorder.recordConversation({
          scope: mapping.scope,
          evaluation: {
            posture: governance.posture.mode,
            evaluatedDecision: governance.evaluatedDecision.disposition,
            effectiveDecision: governance.effectiveDecision.disposition,
            wouldBlock: governance.wouldBlock,
            rules: governance.ruleEvaluations.map(rule => ({
              ruleId: rule.ruleId,
              evaluatedDecision: rule.evaluatedDecision,
              effectiveDecision: rule.effectiveDecision,
              hardSafety: rule.hardSafety,
              wouldBlock: rule.wouldBlock,
            })),
          },
        });
        return {
          intent: result.route.intent,
          signalProfile: result.route.signalProfile,
          continuationSignal: result.route.continuationSignal,
          route: result.route.route,
          routeContract: result.routeGovernance.effectiveDecision.routeContract,
          requestRef: result.route.requestRef,
          executionScope: result.route.executionScope,
        };
      },
    }),
    inject: [GATE_ENFORCEMENT_POSTURE_MAPPER, PROMPT_RUN_GATE_EVALUATION_RECORDER],
  },
  {
    provide: CHAT_COMPOSITION,
    useFactory: (
      processor: ChatInstructionProcessor,
      registry: ChatWorkflowRegistry,
      sessionStore: ChatShareSessionRecorder,
      eventPublisher: ChatEventPublisher,
    ) => composeConversationModule(processor, registry, sessionStore, eventPublisher),
    inject: [
      CHAT_STATE_INSTRUCTION_PROCESSOR,
      CHAT_WORKFLOW_REGISTRY,
      CHAT_SHARE_SESSION_STORE,
      CHAT_EVENT_PUBLISHER,
    ],
  },
];
