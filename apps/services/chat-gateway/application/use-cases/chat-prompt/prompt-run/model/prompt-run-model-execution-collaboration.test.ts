import { describe, expect, it, vi } from 'vitest';
import type {
  ContextReviewer,
} from '../../../../ports/outbound/context/context-reviewer.js';
import type {
  WorkflowAIClient,
} from '../../../../ports/outbound/runtime/index.js';
import {
  PromptRunModelExecutionCollaboration,
} from './prompt-run-model-execution-collaboration.js';

const aiClient: WorkflowAIClient = {
  async generateStructured<T>(): Promise<T> {
    return {} as T;
  },
  async generateText(): Promise<string> {
    return 'ok';
  },
};

const contextReviewer: ContextReviewer = {
  async review() {
    return {
      status: 'sufficient',
      missingContextCandidates: [],
      rationale: 'ok',
    };
  },
};

describe('PromptRunModelExecutionCollaboration', () => {
  it('prepares runtime model interactions from model client and context reviewer ports', () => {
    const generateAgentReply = { conduct: vi.fn() };
    const generateStructuredOutput = { conduct: vi.fn() };
    const evaluateContextSufficiency = { conduct: vi.fn() };
    const modelClientFactory = {
      create: vi.fn(() => ({ client: aiClient })),
    };
    const contextReviewerFactory = {
      create: vi.fn(() => contextReviewer),
    };
    const runtimeModelInteractions = {
      prepare: vi.fn(() => ({
        generateAgentReply,
        generateStructuredOutput,
        evaluateContextSufficiency,
      })),
    };

    const readiness = PromptRunModelExecutionCollaboration.from({
      modelClientFactory,
      contextReviewerFactory,
      runtimeModelInteractions,
    }).prepare({
      modelProviders: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
      modelAuth: [{ providerId: 'openai', selectedModel: 'gpt-test' }],
      providerId: 'openai',
      model: 'gpt-test',
      reasoningEffort: 'medium',
    });

    expect(modelClientFactory.create).toHaveBeenCalledWith({
      providers: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
      auth: [{ providerId: 'openai', selectedModel: 'gpt-test' }],
      preferredProviderId: 'openai',
      preferredModel: 'gpt-test',
      preferredReasoningEffort: 'medium',
    });
    expect(contextReviewerFactory.create).toHaveBeenCalledWith({
      aiClient,
      model: 'gpt-test',
      provider: 'openai',
    });
    expect(runtimeModelInteractions.prepare).toHaveBeenCalledWith({
      workflowClient: aiClient,
      contextReviewer,
    });
    expect(readiness).toMatchObject({
      ok: true,
      modelAuth: [{ providerId: 'openai', selectedModel: 'gpt-test' }],
      generateAgentReply,
      generateStructuredOutput,
      evaluateContextSufficiency,
    });
  });

  it('returns a user-facing error when the model client cannot be created', () => {
    const readiness = PromptRunModelExecutionCollaboration.from({
      modelClientFactory: {
        create: vi.fn(() => ({ client: null, error: 'missing API key' })),
      },
      contextReviewerFactory: {
        create: vi.fn(),
      },
      runtimeModelInteractions: {
        prepare: vi.fn(),
      },
    }).prepare({
      modelProviders: [],
      modelAuth: [],
    });

    expect(readiness).toEqual({
      ok: false,
      message: 'missing API key',
    });
  });
});
