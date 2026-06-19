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
import {
  AnthropicHttpWorkflowAIClient,
  OllamaHttpWorkflowAIClient,
  OpenAIHttpWorkflowAIClient,
} from './http-workflow-ai-clients.js';
import { CliWorkflowAIClient, type CliModelTool } from './cli-workflow-ai-client.js';
import { NodeCliCommandRunner, type CliCommandRunner } from './cli-command-runner.js';

export interface CreateWorkflowAIClientInput {
  readonly providers: readonly ModelExecutionProvider[];
  readonly credentials: readonly ModelExecutionCredential[];
  readonly preferredProviderId?: string;
  readonly preferredModel?: string;
  readonly preferredReasoningEffort?: WorkflowAIReasoningEffort;
  readonly runner?: CliCommandRunner;
}

export type WorkflowAIClientCreation =
  | { readonly ok: true; readonly client: WorkflowAIClient; readonly config: ExecutableModelConfig }
  | { readonly ok: false; readonly reason: string; readonly message: string };

function unsupportedResolution(resolution: ModelSettingsResolution): WorkflowAIClientCreation {
  return {
    ok: false,
    reason: resolution.ok ? 'unsupported_model_connection' : resolution.reason,
    message: resolution.ok
      ? '지원하지 않는 AI 모델 연결 방식입니다.'
      : resolution.message,
  };
}

function cliToolFor(config: ExecutableModelConfig): CliModelTool | undefined {
  if (config.providerKind === 'anthropic') return 'claude';
  if (config.providerKind === 'openai') return 'codex';
  if (config.providerKind === 'ollama') return 'ollama';
  return undefined;
}

function createClientFromConfig(
  config: ExecutableModelConfig,
  runner: CliCommandRunner,
): WorkflowAIClient | undefined {
  const { connection } = config;

  if (connection.method === 'apiKey') {
    if (config.providerKind === 'anthropic') {
      return new AnthropicHttpWorkflowAIClient(
        connection.apiKey,
        connection.baseUrl,
        config.model,
      );
    }
    if (config.providerKind === 'openai') {
      return new OpenAIHttpWorkflowAIClient(
        connection.apiKey,
        connection.baseUrl,
        config.model,
        connection.organization,
      );
    }
    if (config.providerKind === 'ollama') {
      return new OllamaHttpWorkflowAIClient(
        connection.baseUrl,
        config.model,
        connection.apiKey,
      );
    }
  }

  if (connection.method === 'localHttp' && config.providerKind === 'ollama') {
    return new OllamaHttpWorkflowAIClient(
      connection.baseUrl,
      config.model,
      connection.apiKey,
    );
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

  const runner = input.runner ?? new NodeCliCommandRunner();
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
