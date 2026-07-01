import { describe, expect, it } from 'vitest';
import {
  AgentReplyStreamGenerator,
  createGenerateAgentReplyUseCase,
  DefaultGeneratedTextReplyStreamAssembler,
  GeneratedTextReplyStream,
  type GeneratedTextReplyStreamAssembly,
} from '../application/use-cases/generate-agent-reply-use-case.js';
import {
  createGenerateStructuredOutputUseCase,
  StructuredOutputGenerator,
} from '../application/use-cases/generate-structured-output-use-case.js';
import type {
  WorkflowAIClient,
  WorkflowAIStreamEvent,
} from '../application/ports/outbound/workflow-ai-client.js';
import {
  WorkflowAIChatTranscript,
  WorkflowAITextReply,
} from '../domain/runtime-session/index.js';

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

  it('exposes fallback text reply projection through a reusable stream material', () => {
    expect(GeneratedTextReplyStream.from('hello').events()).toEqual([
      { type: 'started' },
      { type: 'text_delta', text: 'hello' },
      { type: 'completed', text: 'hello' },
    ]);
  });

  it('exposes agent reply generation through an application collaborator', async () => {
    const client: WorkflowAIClient = {
      async generateStructured<T>() {
        return {} as T;
      },
      generateText: async () => 'hello from collaborator',
    };

    await expect(collect(new AgentReplyStreamGenerator(client).stream({
      messages: [{ role: 'user', content: 'hi' }],
    }))).resolves.toEqual([
      { type: 'started' },
      { type: 'text_delta', text: 'hello from collaborator' },
      { type: 'completed', text: 'hello from collaborator' },
    ]);
  });

  it('assembles fallback text reply streams through an injected collaborator', async () => {
    const received: string[] = [];
    const defaultAssembler = new DefaultGeneratedTextReplyStreamAssembler();
    const fallbackStreamAssembler: GeneratedTextReplyStreamAssembly = {
      assemble(text) {
        received.push(text);
        return defaultAssembler.assemble(text);
      },
    };
    const client: WorkflowAIClient = {
      async generateStructured<T>() {
        return {} as T;
      },
      generateText: async () => 'hello from injected fallback',
    };

    await expect(collect(new AgentReplyStreamGenerator(
      client,
      fallbackStreamAssembler,
    ).stream({
      messages: [{ role: 'user', content: 'hi' }],
    }))).resolves.toEqual([
      { type: 'started' },
      { type: 'text_delta', text: 'hello from injected fallback' },
      { type: 'completed', text: 'hello from injected fallback' },
    ]);
    expect(received).toEqual(['hello from injected fallback']);
  });

  it('fallback text reply chunks are described by the runtime-session domain', async () => {
    const text = `${'a'.repeat(180)}b`;
    const client: WorkflowAIClient = {
      async generateStructured<T>() {
        return {} as T;
      },
      generateText: async () => text,
    };

    expect(WorkflowAITextReply.from(text).textDeltas()).toEqual([
      'a'.repeat(180),
      'b',
    ]);
    await expect(collect(createGenerateAgentReplyUseCase(client).conduct({
      messages: [{ role: 'user', content: 'hi' }],
    }))).resolves.toEqual([
      { type: 'started' },
      { type: 'text_delta', text: 'a'.repeat(180) },
      { type: 'text_delta', text: 'b' },
      { type: 'completed', text },
    ]);
  });

  it('keeps empty generated text as an empty text delta for fallback clients', async () => {
    expect(WorkflowAITextReply.from('').streamEvents()).toEqual([
      { type: 'started' },
      { type: 'text_delta', text: '' },
      { type: 'completed', text: '' },
    ]);
  });
});

describe('WorkflowAIChatTranscript', () => {
  it('appends runtime context to the last user message', () => {
    const transcript = WorkflowAIChatTranscript.from([
      { role: 'user', content: 'first' },
      { role: 'assistant', content: 'answer' },
      { role: 'user', content: 'second' },
    ]);

    expect(transcript.latestUserContent()).toBe('second');
    expect(transcript.withUserContext('runtime context').messages()).toEqual([
      { role: 'user', content: 'first' },
      { role: 'assistant', content: 'answer' },
      { role: 'user', content: 'second\n\nruntime context' },
    ]);
  });

  it('adds a user message when a transcript has no user message', () => {
    const transcript = WorkflowAIChatTranscript.from([
      { role: 'assistant', content: 'answer' },
    ]);

    expect(transcript.latestUserContent()).toBe('');
    expect(transcript.withUserContext('runtime context').messages()).toEqual([
      { role: 'assistant', content: 'answer' },
      { role: 'user', content: 'runtime context' },
    ]);
  });

  it('keeps empty runtime context from changing transcript content', () => {
    const messages = [{ role: 'user' as const, content: 'hello' }];
    const transcript = WorkflowAIChatTranscript.from(messages);
    messages[0] = { role: 'user', content: 'mutated' };

    expect(transcript.withUserContext('').messages()).toEqual([
      { role: 'user', content: 'hello' },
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

  it('exposes structured output generation through an application collaborator', async () => {
    const client: WorkflowAIClient = {
      async generateStructured<T>() {
        return { generated: true } as T;
      },
      generateText: async () => 'unused',
    };

    await expect(new StructuredOutputGenerator(client).generate<{ generated: boolean }>({
      system: 'system',
      user: 'user',
      schema: { type: 'object' },
    })).resolves.toEqual({ generated: true });
  });
});
