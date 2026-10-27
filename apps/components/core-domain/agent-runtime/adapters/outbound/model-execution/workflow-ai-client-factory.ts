import type {
  WorkflowAIClient,
  WorkflowAIReasoningEffort,
} from '../../../application/ports/outbound/workflow-ai-client.js';
import type {
  ExecutableModelConfig,
  ModelExecutionCredential,
  ModelExecutionProvider,
  ModelSettingsResolution,
} from '../../../application/model-execution/model-settings-resolver.js';
import { resolveExecutableModel } from '../../../application/model-execution/model-settings-resolver.js';
import { CliWorkflowAIClient, type CliModelTool } from './cli-workflow-ai-client.js';
import { NodeCliCommandRunner, type CliCommandRunner } from './cli-command-runner.js';
import { OpenAIAgentsWorkflowAIClient } from './openai-agents-workflow-ai-client.js';
import type { RuntimeRouteSession } from '../../../domain/execution-configuration/runtime-route-session.js';

export interface CreateWorkflowAIClientInput {
  readonly providers: readonly ModelExecutionProvider[];
  readonly credentials: readonly ModelExecutionCredential[];
  readonly preferredProviderId?: string;
  readonly preferredModel?: string;
  readonly preferredReasoningEffort?: WorkflowAIReasoningEffort;
  readonly runner?: CliCommandRunner;
  readonly cliTimeoutMs?: number;
  readonly cliMaxBufferBytes?: number;
  /** Private A4 carrier.  It is never part of WorkflowAI* request payloads. */
  readonly runtimeRouteSession?: RuntimeRouteSession;
}

export type WorkflowAIClientCreation =
  | { readonly ok: true; readonly client: WorkflowAIClient; readonly config: ExecutableModelConfig }
  | { readonly ok: false; readonly reason: string; readonly message: string };

function unsupportedResolution(resolution: ModelSettingsResolution): WorkflowAIClientCreation {
  return {
    ok: false,
    reason: resolution.ok ? 'unsupported_model_connection' : resolution.reason,
    message: resolution.ok ? '지원하지 않는 AI 모델 연결 방식입니다.' : resolution.message,
  };
}

function cliToolFor(config: ExecutableModelConfig): CliModelTool | undefined {
  if (config.providerKind === 'anthropic') return 'claude';
  if (config.providerKind === 'openai') return 'codex';
  if (config.providerKind === 'ollama') return 'ollama';
  return undefined;
}

function codexCliEnabled(): boolean {
  return process.env['COLLAB_CODEX_CLI_ENABLED'] === '1';
}

function createClientFromConfig(
  config: ExecutableModelConfig,
  runner: CliCommandRunner,
): WorkflowAIClient | undefined {
  const { connection } = config;

  if (connection.method === 'apiKey' && config.providerKind === 'openai') {
    return new OpenAIAgentsWorkflowAIClient({
      apiKey: connection.apiKey,
      baseUrl: connection.baseUrl,
      organization: connection.organization,
      model: config.model,
    });
  }

  if (connection.method === 'cli' || connection.method === 'cloudSignin') {
    const tool = cliToolFor(config);
    if (!tool) return undefined;
    return new CliWorkflowAIClient({ tool, model: config.model, runner });
  }

  return undefined;
}

export function createWorkflowAIClientForModel(
  input: CreateWorkflowAIClientInput,
): WorkflowAIClientCreation {
  const resolution = resolveExecutableModel(input);
  if (!resolution.ok) return unsupportedResolution(resolution);
  if (
    resolution.config.providerKind === 'openai' &&
    (resolution.config.connection.method === 'cli' ||
      resolution.config.connection.method === 'cloudSignin') &&
    !codexCliEnabled()
  ) {
    return {
      ok: false,
      reason: 'provider_host_mechanism_unavailable',
      message: 'provider host enforcement blocked',
    };
  }

  const runner =
    input.runner ??
    new NodeCliCommandRunner({
      timeoutMs: input.cliTimeoutMs,
      maxBuffer: input.cliMaxBufferBytes,
    });
  const client = createClientFromConfig(resolution.config, runner);

  if (!client) {
    return {
      ok: false,
      reason: 'unsupported_model_connection',
      message: `${resolution.config.providerId} 모델 연결 방식을 실행할 수 없습니다.`,
    };
  }

  return { ok: true, client, config: resolution.config };
}
