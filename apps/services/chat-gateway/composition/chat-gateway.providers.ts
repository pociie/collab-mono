import { DaprClient } from '@dapr/dapr';
import {
  createChatComposition,
  createGoalWorkflowRegistry,
  DaprEventPublisher,
  InMemoryShareSessionStore,
} from '@collab/feature-conversation/openai';
import {
  createResolveCoordinationApprovalUseCase,
  type InstructionProcessor,
} from '@collab/feature-conversation';
import { createServerAIClient } from '../adapters/outbound/model/server-ai-clients.js';
import { fetchTeamModelSettings } from '../adapters/outbound/team-settings/team-settings-client.js';
import { createFileAgentRuntimeProfileReader } from '../adapters/outbound/agent-profile/file-agent-runtime-profile-reader.js';
import type {
  AgentRuntimeProfileReader,
  ModelClientFactory,
  TeamModelSettingsReader,
} from '../application/ports/outbound/chat-prompt-ports.js';
import {
  CHAT_COMPOSITION,
  CHAT_EVENT_PUBLISHER,
  CHAT_INSTRUCTION_PROCESSOR,
  CHAT_SHARE_SESSION_STORE,
  CHAT_WORKFLOW_REGISTRY,
  CLOSE_DISCUSSION,
  CONFIRM_PLAN,
  DAPR_CLIENT,
  HALT_EXECUTION,
  OPEN_CHAT_SESSION,
  PUBLISH_MESSAGE,
  RECEIVE_INSTRUCTION,
  RESOLVE_COORDINATION_APPROVAL,
  SUBMIT_ADJUSTMENT,
} from './chat-gateway.tokens.js';
import {
  AGENT_RUNTIME_PROFILE_READER,
  MODEL_CLIENT_FACTORY,
  TEAM_MODEL_SETTINGS_READER,
} from '../application/ports/outbound/chat-prompt-ports.js';

type ChatComposition = ReturnType<typeof createChatComposition>;
type ShareSessionStore = InstanceType<typeof InMemoryShareSessionStore>;
type ChatWorkflowRegistry = Parameters<typeof createChatComposition>[1];
type ChatEventPublisher = Parameters<typeof createChatComposition>[3];

// InstructionProcessor stub. SDK-backed execution is composed here once the
// chat runtime is ready to swap the transport wiring without changing Gateway.
const stubProcessor = {
  conductSingle: () => {},
  conductPlan: () => {},
  halt: (_executionId: string) => {},
};

export const CHAT_GATEWAY_PROVIDERS = [
  { provide: DAPR_CLIENT, useFactory: () => new DaprClient() },
  {
    provide: CHAT_EVENT_PUBLISHER,
    useFactory: (dapr: DaprClient) => new DaprEventPublisher(dapr),
    inject: [DAPR_CLIENT],
  },
  {
    provide: CHAT_SHARE_SESSION_STORE,
    useFactory: () => new InMemoryShareSessionStore(),
  },
  {
    provide: CHAT_WORKFLOW_REGISTRY,
    useFactory: () => createGoalWorkflowRegistry([]),
  },
  {
    provide: CHAT_INSTRUCTION_PROCESSOR,
    useFactory: (): InstructionProcessor => stubProcessor,
  },
  {
    provide: TEAM_MODEL_SETTINGS_READER,
    useFactory: (): TeamModelSettingsReader => ({ read: fetchTeamModelSettings }),
  },
  {
    provide: MODEL_CLIENT_FACTORY,
    useFactory: (): ModelClientFactory => ({ create: createServerAIClient }),
  },
  {
    provide: AGENT_RUNTIME_PROFILE_READER,
    useFactory: (): AgentRuntimeProfileReader => createFileAgentRuntimeProfileReader(),
  },
  {
    provide: CHAT_COMPOSITION,
    useFactory: (
      processor: InstructionProcessor,
      registry: ChatWorkflowRegistry,
      sessionStore: ShareSessionStore,
      eventPublisher: ChatEventPublisher,
    ) => createChatComposition(processor, registry, sessionStore, eventPublisher),
    inject: [
      CHAT_INSTRUCTION_PROCESSOR,
      CHAT_WORKFLOW_REGISTRY,
      CHAT_SHARE_SESSION_STORE,
      CHAT_EVENT_PUBLISHER,
    ],
  },
  { provide: OPEN_CHAT_SESSION, useFactory: (composition: ChatComposition) => composition.openChatSession, inject: [CHAT_COMPOSITION] },
  { provide: PUBLISH_MESSAGE, useFactory: (composition: ChatComposition) => composition.publishMessage, inject: [CHAT_COMPOSITION] },
  { provide: RECEIVE_INSTRUCTION, useFactory: (composition: ChatComposition) => composition.receiveInstruction, inject: [CHAT_COMPOSITION] },
  { provide: HALT_EXECUTION, useFactory: (composition: ChatComposition) => composition.haltExecution, inject: [CHAT_COMPOSITION] },
  { provide: CONFIRM_PLAN, useFactory: (composition: ChatComposition) => composition.confirmExecutionPlan, inject: [CHAT_COMPOSITION] },
  { provide: SUBMIT_ADJUSTMENT, useFactory: (composition: ChatComposition) => composition.submitAdjustment, inject: [CHAT_COMPOSITION] },
  { provide: CLOSE_DISCUSSION, useFactory: (composition: ChatComposition) => composition.closeDiscussion, inject: [CHAT_COMPOSITION] },
  { provide: RESOLVE_COORDINATION_APPROVAL, useFactory: createResolveCoordinationApprovalUseCase },
];
