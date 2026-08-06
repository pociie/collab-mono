import { beforeEach, describe, expect, it, vi } from 'vitest';
import { providerHostReady } from '../application/model-execution/provider-host-enforcement.js';
import { OpenAIAgentsWorkflowAIClient } from '../adapters/outbound/model-execution/openai-agents-workflow-ai-client.js';
import type { ProviderHostMechanismAttestation } from '../adapters/outbound/model-execution/provider-host-mechanism-attestation.js';
import { createWorkflowAIClientForModel } from '../adapters/outbound/model-execution/workflow-ai-client-factory.js';

const sdk = vi.hoisted(() => ({
  agentConfigurations: [] as Record<string, unknown>[],
  providerConfigurations: [] as Record<string, unknown>[],
  providerInstances: [] as object[],
  runnerConfigurations: [] as Record<string, unknown>[],
  runCalls: [] as {
    readonly agent: unknown;
    readonly prompt: unknown;
    readonly options: Record<string, unknown>;
  }[],
  runResults: [] as unknown[],
}));

vi.mock('@openai/agents', () => ({
  Agent: class {
    constructor(configuration: Record<string, unknown>) {
      sdk.agentConfigurations.push(configuration);
    }
  },
  OpenAIProvider: class {
    constructor(configuration: Record<string, unknown>) {
      sdk.providerConfigurations.push(configuration);
      sdk.providerInstances.push(this);
    }
  },
  Runner: class {
    constructor(configuration: Record<string, unknown>) {
      sdk.runnerConfigurations.push(configuration);
    }

    run(agent: unknown, prompt: unknown, options: Record<string, unknown>): unknown {
      sdk.runCalls.push({ agent, prompt, options });
      return sdk.runResults.shift();
    }
  },
}));

const readyAttestation: ProviderHostMechanismAttestation = {
  attestCli: vi.fn(),
  attestOpenAIAgents: () => providerHostReady('openai_agents_sdk'),
  attestStrandsAgents: () => providerHostReady('strands_agents_sdk'),
};

function streamedResult(): object {
  return {
    finalOutput: Promise.resolve('stream complete'),
    async *[Symbol.asyncIterator]() {
      yield {
        type: 'raw_model_stream_event',
        data: {
          type: 'response.reasoning_summary_text.delta',
          delta: 'brief thought',
        },
      };
      yield {
        type: 'raw_model_stream_event',
        data: { type: 'response.output_text.delta', delta: 'stream text' },
      };
    },
  };
}

describe('OpenAIAgentsWorkflowAIClient execution bounds', () => {
  beforeEach(() => {
    sdk.agentConfigurations.length = 0;
    sdk.providerConfigurations.length = 0;
    sdk.providerInstances.length = 0;
    sdk.runnerConfigurations.length = 0;
    sdk.runCalls.length = 0;
    sdk.runResults.length = 0;
  });

  it('applies low reasoning and one turn to structured, text, and streaming runs', async () => {
    const controller = new AbortController();
    const client = new OpenAIAgentsWorkflowAIClient({
      apiKey: 'test-openai-key',
      baseUrl: 'https://api.example.test/v1',
      organization: 'test-organization',
      model: 'gpt-selected',
      reasoningEffort: 'low',
      providerHostAttestation: readyAttestation,
    });
    sdk.runResults.push(
      { finalOutput: '{"accepted":true}' },
      { finalOutput: 'text complete' },
      streamedResult(),
    );
    const structuredInput = {
      system: 'structured system',
      user: 'structured user',
      schema: { type: 'object' },
      cancellationSignal: controller.signal,
    };
    const textInput = {
      system: 'text system',
      messages: [{ role: 'user' as const, content: 'text user' }],
      cancellationSignal: controller.signal,
    };
    const streamInput = {
      system: 'stream system',
      messages: [{ role: 'user' as const, content: 'stream user' }],
      cancellationSignal: controller.signal,
    };

    await expect(
      client.generateStructured<{ accepted: boolean }>(structuredInput),
    ).resolves.toEqual({ accepted: true });
    await expect(client.generateText(textInput)).resolves.toBe('text complete');
    const streamEvents = [];
    for await (const event of client.streamText(streamInput)) {
      streamEvents.push(event);
    }

    expect(sdk.providerConfigurations).toEqual([
      {
        apiKey: 'test-openai-key',
        baseURL: 'https://api.example.test/v1',
        organization: 'test-organization',
      },
    ]);
    expect(sdk.agentConfigurations).toHaveLength(3);
    for (const configuration of sdk.agentConfigurations) {
      expect(configuration).toMatchObject({
        model: 'gpt-selected',
        modelSettings: { reasoning: { effort: 'low' } },
        tools: [],
        mcpServers: [],
        handoffs: [],
      });
    }
    expect(sdk.runnerConfigurations).toEqual([
      { modelProvider: sdk.providerInstances[0], tracingDisabled: true },
      { modelProvider: sdk.providerInstances[0], tracingDisabled: true },
      { modelProvider: sdk.providerInstances[0], tracingDisabled: true },
    ]);
    expect(sdk.runCalls.map(call => call.options)).toEqual([
      { stream: false, signal: controller.signal, maxTurns: 1 },
      { stream: false, signal: controller.signal, maxTurns: 1 },
      { stream: true, signal: controller.signal, maxTurns: 1 },
    ]);
    expect(streamEvents).toEqual([
      { type: 'started' },
      { type: 'reasoning_summary_delta', text: 'brief thought' },
      { type: 'text_delta', text: 'stream text' },
      { type: 'completed', text: 'stream complete' },
    ]);
  });

  it('preserves SDK defaults when no reasoning effort is supplied', async () => {
    const client = new OpenAIAgentsWorkflowAIClient({
      apiKey: 'test-openai-key',
      model: 'gpt-default-reasoning',
      providerHostAttestation: readyAttestation,
    });
    sdk.runResults.push({ finalOutput: 'complete' });

    await client.generateText({ messages: [{ role: 'user', content: 'hello' }] });

    expect(sdk.agentConfigurations[0]).not.toHaveProperty('modelSettings');
    expect(sdk.runCalls[0]?.options).toEqual({
      stream: false,
      signal: undefined,
      maxTurns: 1,
    });
  });

  it('passes the exact factory-resolved model, credentials, and reasoning effort', async () => {
    const creation = createWorkflowAIClientForModel({
      providers: [
        {
          id: 'openai',
          kind: 'openai',
          baseUrl: 'https://provider.example.test/v1',
          models: ['gpt-fallback', 'gpt-selected'],
        },
      ],
      credentials: [
        {
          providerId: 'openai',
          connectionMethod: 'apiKey',
          apiKey: 'factory-test-key',
          baseUrl: 'https://credential.example.test/v1',
          organization: 'factory-organization',
          selectedModel: 'gpt-fallback',
          reasoningEffort: 'high',
        },
      ],
      preferredProviderId: 'openai',
      preferredModel: 'gpt-selected',
      preferredReasoningEffort: 'low',
    });
    expect(creation).toMatchObject({
      ok: true,
      config: {
        providerId: 'openai',
        providerKind: 'openai',
        model: 'gpt-selected',
        reasoningEffort: 'low',
      },
    });
    if (!creation.ok) throw new Error('expected an executable OpenAI model');
    sdk.runResults.push({ finalOutput: 'factory complete' });

    await expect(
      creation.client.generateText({ messages: [{ role: 'user', content: 'hello' }] }),
    ).resolves.toBe('factory complete');

    expect(sdk.providerConfigurations).toEqual([
      {
        apiKey: 'factory-test-key',
        baseURL: 'https://credential.example.test/v1',
        organization: 'factory-organization',
      },
    ]);
    expect(sdk.agentConfigurations).toEqual([
      expect.objectContaining({
        model: 'gpt-selected',
        modelSettings: { reasoning: { effort: 'low' } },
        tools: [],
        mcpServers: [],
        handoffs: [],
      }),
    ]);
    expect(sdk.runCalls[0]?.options).toEqual({
      stream: false,
      signal: undefined,
      maxTurns: 1,
    });
  });
});
