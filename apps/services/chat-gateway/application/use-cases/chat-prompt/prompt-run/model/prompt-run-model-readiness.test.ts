import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunModelReadiness,
} from './prompt-run-model-readiness.js';

const requestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Write docs',
};

describe('PromptRunModelReadiness', () => {
  it('prepares model execution interactions when the model client is available', () => {
    const workflowClient = {};
    const generatedInteractions = {
      generateAgentReply: { conduct: vi.fn() },
      generateStructuredOutput: { conduct: vi.fn() },
      evaluateContextSufficiency: { conduct: vi.fn() },
    };
    const clientPublisher = { replyError: vi.fn() };

    const result = PromptRunModelReadiness.from({
      modelClientFactory: {
        create: vi.fn(() => ({ client: workflowClient })),
      } as never,
      contextReviewerFactory: {
        create: vi.fn(() => ({ review: vi.fn() })),
      } as never,
      runtimeModelInteractions: {
        prepare: vi.fn(() => generatedInteractions),
      } as never,
      clientPublisher,
    }).prepare({
      client: { emit: vi.fn() },
      teamSettings: {
        modelProviders: [],
        modelAuth: [{ providerId: 'openai', authenticated: true }],
        entries: [],
        declarations: [],
      },
      providerId: 'openai',
      model: 'gpt-test',
      requestRef,
    });

    expect(result).toMatchObject({
      ok: true,
      generateAgentReply: generatedInteractions.generateAgentReply,
      generateStructuredOutput: generatedInteractions.generateStructuredOutput,
      evaluateContextSufficiency: generatedInteractions.evaluateContextSufficiency,
    });
    expect(clientPublisher.replyError).not.toHaveBeenCalled();
  });

  it('publishes unavailable response when model execution cannot be prepared', () => {
    const client = { emit: vi.fn() };
    const clientPublisher = { replyError: vi.fn() };

    const result = PromptRunModelReadiness.from({
      modelClientFactory: {
        create: vi.fn(() => ({ error: 'missing API key' })),
      } as never,
      contextReviewerFactory: {
        create: vi.fn(),
      } as never,
      runtimeModelInteractions: {
        prepare: vi.fn(),
      } as never,
      clientPublisher,
    }).prepare({
      client,
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
    });

    expect(result).toEqual({
      ok: false,
      message: 'missing API key',
    });
    expect(clientPublisher.replyError).toHaveBeenCalledWith(client, {
      message: 'missing API key',
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
    });
  });
});
