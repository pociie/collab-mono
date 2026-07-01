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
import {
  routeQualityRecommendationsFor,
} from '@collab/feature-conversation/composition';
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
  DYNAMIC_WORKFLOW_PREPARATION_COMPOSITION,
  NEGOTIATION_SESSION_COMPOSITION,
  RUNTIME_EXECUTION_PREPARATION_COMPOSITION,
} from './chat-gateway.tokens.js';

export const RUNTIME_COLLABORATION_PROVIDERS: Provider[] = [
  {
    provide: RUNTIME_EXECUTION_PREPARATION_COMPOSITION,
    useFactory: (): RuntimeExecutionPreparationUseCases => runtimeExecutionPreparationUseCases(),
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
    useFactory: (composition: RuntimeExecutionPreparationUseCases) => composition.prepareRuntimeExecution,
    inject: [RUNTIME_EXECUTION_PREPARATION_COMPOSITION],
  },
  {
    provide: PREPARE_COMPANION_AGENT_TURN,
    useFactory: (composition: DynamicWorkflowPreparationUseCases) => composition.prepareCompanionAgentTurn,
    inject: [DYNAMIC_WORKFLOW_PREPARATION_COMPOSITION],
  },
  {
    provide: PREPARE_DYNAMIC_WORKFLOW_EXECUTION,
    useFactory: (composition: DynamicWorkflowPreparationUseCases) => composition.prepareDynamicWorkflowExecution,
    inject: [DYNAMIC_WORKFLOW_PREPARATION_COMPOSITION],
  },
  {
    provide: MERGE_DYNAMIC_WORKFLOW_CONSENSUS,
    useFactory: (composition: DynamicWorkflowPreparationUseCases) => composition.mergeDynamicWorkflowConsensus,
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
