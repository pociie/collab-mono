import type { Provider } from '@nestjs/common';
import {
  CHAT_PROMPT_CLIENT_PUBLISHER,
  type ChatPromptClientPublisher,
} from '../application/ports/outbound/publisher/chat-prompt-client-publisher.js';
import { ChatPromptWorkflowService } from '../application/use-cases/chat-prompt/chat-prompt-workflow.service.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';
import { RunStatusWorkflowService } from '../application/use-cases/chat-prompt/run/run-status-workflow.service.js';
import {
  CoordinationWorkflowService,
  type CoordinationContinuationRequests,
  type CoordinationResolutionApplier,
  type CoordinationStatusReader,
} from '../application/use-cases/negotiation/workflow/coordination-workflow.service.js';
import { NegotiationRegistryService } from '../application/use-cases/negotiation/registry/negotiation-registry.service.js';
import { NegotiationResolutionWorkflowService } from '../application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.js';
import { PromptRunShadowModeContinuationTransferCoordinator } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import {
  RESOLVE_COORDINATION,
  RESOLVE_NEGOTIATION,
  SUBMIT_COORDINATION_RESPONSE,
} from '../application/ports/inbound/coordination-use-case-ports.js';

export const COORDINATION_PROVIDERS: Provider[] = [
  NegotiationRegistryService,
  {
    provide: NegotiationResolutionWorkflowService,
    inject: [CHAT_PROMPT_CLIENT_PUBLISHER, PromptRunShadowModeContinuationTransferCoordinator],
    useFactory: (
      clientPublisher: ChatPromptClientPublisher,
      continuationTransfer: PromptRunShadowModeContinuationTransferCoordinator,
    ) => new NegotiationResolutionWorkflowService(clientPublisher, undefined, continuationTransfer),
  },
  {
    provide: CoordinationWorkflowService,
    inject: [
      NegotiationRegistryService,
      NegotiationResolutionWorkflowService,
      RunRegistryService,
      RunStatusWorkflowService,
      ChatPromptWorkflowService,
      CHAT_PROMPT_CLIENT_PUBLISHER,
    ],
    useFactory: (
      negotiations: NegotiationRegistryService,
      negotiationResolution: CoordinationResolutionApplier,
      runs: RunRegistryService,
      runStatus: CoordinationStatusReader,
      chatPrompts: CoordinationContinuationRequests,
      clientPublisher: ChatPromptClientPublisher,
    ) =>
      new CoordinationWorkflowService(
        negotiations,
        negotiationResolution,
        runs,
        runStatus,
        chatPrompts,
        clientPublisher,
      ),
  },
  {
    provide: RESOLVE_NEGOTIATION,
    useExisting: CoordinationWorkflowService,
  },
  {
    provide: RESOLVE_COORDINATION,
    useExisting: CoordinationWorkflowService,
  },
  {
    provide: SUBMIT_COORDINATION_RESPONSE,
    useExisting: CoordinationWorkflowService,
  },
];
