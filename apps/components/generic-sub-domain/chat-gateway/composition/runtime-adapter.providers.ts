import type { Provider } from '@nestjs/common';
import type {
  RuntimeExecutionPreparationUseCases,
} from '@collab/feature-agent-runtime/composition';
import { createFileMcpDescriptorApprovalCache } from '../adapters/outbound/agent-artifact/file-mcp-descriptor-approval-cache.js';
import { createFileRuntimeArtifactReader } from '../adapters/outbound/agent-artifact/file-runtime-artifact-reader.js';
import { createFileAgentRuntimeProfileReader } from '../adapters/outbound/agent-profile/file-agent-runtime-profile-reader.js';
import {
  createServerAgentRuntimeDriver,
  createServerAIClient,
} from '../adapters/outbound/model/server-ai-clients.js';
import { LocalRuntimeExecutionEnvironmentService } from '../adapters/outbound/runtime/local-runtime-execution-environment.service.js';
import { fetchTeamModelSettings } from '../adapters/outbound/team-settings/team-settings-client.js';
import {
  CHAT_GATEWAY_SECURITY_OPTIONS,
  type ChatGatewaySecurityOptions,
} from './security/chat-gateway-security.options.js';
import {
  MCP_DESCRIPTOR_APPROVAL_CACHE,
  type McpDescriptorApprovalCache,
} from '../application/ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import {
  TEAM_MODEL_SETTINGS_READER,
  type TeamModelSettingsReader,
} from '../application/ports/outbound/model-settings/team-model-settings.js';
import {
  AGENT_RUNTIME_PROFILE_READER,
  type AgentRuntimeProfileReader,
} from '../application/ports/outbound/runtime/agent-runtime-profile-reader.js';
import {
  RUNTIME_ARTIFACT_READER,
  type RuntimeArtifactReader,
} from '../application/ports/outbound/runtime/runtime-artifact-reader.js';
import { RUNTIME_EXECUTION_ENVIRONMENT } from '../application/ports/outbound/runtime/runtime-execution-environment.js';
import {
  AGENT_RUNTIME_DRIVER_FACTORY,
  MODEL_CLIENT_FACTORY,
  type AgentRuntimeDriverFactoryPort,
  type ModelClientFactory,
} from '../application/ports/outbound/runtime/runtime-model-client.js';
import {
  RUNTIME_EXECUTION_PREPARATION_COMPOSITION,
} from './chat-gateway.tokens.js';

export const RUNTIME_ADAPTER_PROVIDERS: Provider[] = [
  {
    provide: TEAM_MODEL_SETTINGS_READER,
    useFactory: (options: ChatGatewaySecurityOptions): TeamModelSettingsReader => ({
      read: (teamId, userId) =>
        fetchTeamModelSettings(teamId, userId, {
          serviceUrl: options.adminServiceUrl,
          authority: options.serviceAuthorities.admin,
        }),
    }),
    inject: [CHAT_GATEWAY_SECURITY_OPTIONS],
  },
  {
    provide: MODEL_CLIENT_FACTORY,
    useFactory: (composition: RuntimeExecutionPreparationUseCases): ModelClientFactory => {
      return { create: request => createServerAIClient(composition.runtimeModelAdapters, request) };
    },
    inject: [RUNTIME_EXECUTION_PREPARATION_COMPOSITION],
  },
  {
    provide: AGENT_RUNTIME_DRIVER_FACTORY,
    useFactory: (composition: RuntimeExecutionPreparationUseCases): AgentRuntimeDriverFactoryPort => {
      return { create: request => createServerAgentRuntimeDriver(composition.runtimeModelAdapters, request) };
    },
    inject: [RUNTIME_EXECUTION_PREPARATION_COMPOSITION],
  },
  {
    provide: AGENT_RUNTIME_PROFILE_READER,
    useFactory: (): AgentRuntimeProfileReader => createFileAgentRuntimeProfileReader(),
  },
  {
    provide: RUNTIME_ARTIFACT_READER,
    useFactory: (): RuntimeArtifactReader => createFileRuntimeArtifactReader(),
  },
  {
    provide: RUNTIME_EXECUTION_ENVIRONMENT,
    useFactory: (): LocalRuntimeExecutionEnvironmentService =>
      new LocalRuntimeExecutionEnvironmentService(),
  },
  {
    provide: MCP_DESCRIPTOR_APPROVAL_CACHE,
    useFactory: (): McpDescriptorApprovalCache => createFileMcpDescriptorApprovalCache(),
  },
];
