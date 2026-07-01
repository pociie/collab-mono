import { describe, expect, it } from 'vitest';
import { createGenerateAgentReplyUseCase } from '../application/use-cases/generate-agent-reply-use-case.js';
import { createGenerateStructuredOutputUseCase } from '../application/use-cases/generate-structured-output-use-case.js';
import type {
  WorkflowAIClient,
  WorkflowAIStreamEvent,
} from '../application/ports/outbound/workflow-ai-client.js';

async function collect(events: AsyncIterable<WorkflowAIStreamEvent>): Promise<WorkflowAIStreamEvent[]> {
  const collected: WorkflowAIStreamEvent[] = [];
  for await (const event of events) collected.push(event);
  return collected;
}

describe('GenerateAgentReplyUseCase', () => {
  it('stream 지원 client의 stream events를 그대로 전달한다', async () => {
    const client: WorkflowAIClient = {
      async generateStructured<T>() {
        return {} as T;
      },
      generateText: async () => 'fallback',
      async *streamText() {
        yield { type: 'started' };
        yield { type: 'text_delta', text: 'hello' };
        yield { type: 'completed', text: 'hello' };
      },
    };

    await expect(collect(createGenerateAgentReplyUseCase(client).conduct({
      messages: [{ role: 'user', content: 'hi' }],
    }))).resolves.toEqual([
      { type: 'started' },
      { type: 'text_delta', text: 'hello' },
      { type: 'completed', text: 'hello' },
    ]);
  });

  it('stream 미지원 client의 text reply를 stream events로 정규화한다', async () => {
    const client: WorkflowAIClient = {
      async generateStructured<T>() {
        return {} as T;
      },
      generateText: async () => 'hello',
    };

    await expect(collect(createGenerateAgentReplyUseCase(client).conduct({
      messages: [{ role: 'user', content: 'hi' }],
    }))).resolves.toEqual([
      { type: 'started' },
      { type: 'text_delta', text: 'hello' },
      { type: 'completed', text: 'hello' },
    ]);
  });
});

describe('GenerateStructuredOutputUseCase', () => {
  it('structured output 생성을 WorkflowAIClient 경계로 위임한다', async () => {
    const client: WorkflowAIClient = {
      async generateStructured<T>() {
        return { ok: true } as T;
      },
      generateText: async () => 'unused',
    };

    await expect(createGenerateStructuredOutputUseCase(client).conduct<{ ok: boolean }>({
      system: 'system',
      user: 'user',
      schema: { type: 'object' },
    })).resolves.toEqual({ ok: true });
  });
});
