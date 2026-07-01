import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ChatGateway } from './adapters/inbound/websocket/chat.gateway.js';
import { chatCommandHandlers, chatEventHandlers } from './adapters/inbound/cqrs/index.js';
import { CHAT_GATEWAY_PROVIDERS } from './composition/chat-gateway.providers.js';
import { ApprovalRegistryService } from './application/use-cases/approvals/approval-registry.service.js';
import { WorkspaceApprovalWorkflowService } from './application/use-cases/approvals/workspace-approval-workflow.service.js';
import { ChatPromptClientPublisherService } from './adapters/outbound/socket/chat-prompt-client-publisher.service.js';
import { ChatPromptWorkflowService } from './application/use-cases/chat-prompt/chat-prompt-workflow.service.js';
import {
  CHAT_CONTEXT_REVIEWER_FACTORY,
  CHAT_PROMPT_CLIENT_PUBLISHER,
  RUN_GATEWAY_PUBLISHER,
  RUN_QUALITY_OBSERVER,
  RUN_SESSION_PERSISTENCE,
  RUN_STORE,
  WORKFLOW_MODIFICATION_PARSER,
  WORKSPACE_DOCUMENT_READER,
} from './application/ports/outbound/chat-prompt-ports.js';
import { RunGatewayPublisherService } from './adapters/outbound/socket/run-gateway-publisher.service.js';
import { RunQualityObserverService } from './adapters/outbound/quality/run-quality-observer.service.js';
import { RunRegistryService } from './application/use-cases/chat-prompt/run-registry.service.js';
import { RunSessionPersistenceService } from './adapters/outbound/session/run-session-persistence.service.js';
import { RunStoreService } from './adapters/outbound/memory/run-store.service.js';
import { ChatSocketEmitterService } from './adapters/outbound/socket/chat-socket-emitter.service.js';
import { WorkflowModificationService } from './application/use-cases/workflow-modification/workflow-modification.service.js';
import { ChatContextReviewerFactoryService } from './adapters/outbound/context-reviewer/context-reviewer-client.js';
import { WorkspaceDocumentClient } from './adapters/outbound/workspace-document/workspace-document-client.js';
import { WorkflowModificationParserService } from './adapters/outbound/workflow-modification/workflow-modification-parser.js';

@Module({
  imports: [CqrsModule],
  providers: [
    ChatGateway,
    ...CHAT_GATEWAY_PROVIDERS,
    ApprovalRegistryService,
    WorkspaceApprovalWorkflowService,
    {
      provide: CHAT_PROMPT_CLIENT_PUBLISHER,
      useClass: ChatPromptClientPublisherService,
    },
    {
      provide: CHAT_CONTEXT_REVIEWER_FACTORY,
      useClass: ChatContextReviewerFactoryService,
    },
    {
      provide: WORKSPACE_DOCUMENT_READER,
      useClass: WorkspaceDocumentClient,
    },
    {
      provide: WORKFLOW_MODIFICATION_PARSER,
      useClass: WorkflowModificationParserService,
    },
    ChatPromptWorkflowService,
    RunRegistryService,
    {
      provide: RUN_STORE,
      useClass: RunStoreService,
    },
    {
      provide: RUN_GATEWAY_PUBLISHER,
      useClass: RunGatewayPublisherService,
    },
    {
      provide: RUN_SESSION_PERSISTENCE,
      useClass: RunSessionPersistenceService,
    },
    {
      provide: RUN_QUALITY_OBSERVER,
      useClass: RunQualityObserverService,
    },
    ChatSocketEmitterService,
    WorkflowModificationService,
    ...chatCommandHandlers,
    ...chatEventHandlers,
  ],
})
export class AppModule {}
