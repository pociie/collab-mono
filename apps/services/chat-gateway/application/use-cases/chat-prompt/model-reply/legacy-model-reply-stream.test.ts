import { describe, expect, it } from 'vitest';
import type {
  WorkflowAIStreamEvent,
} from '../../../ports/outbound/runtime/runtime-read-model.js';
import {
  consumeLegacyModelReplyStream,
  runTraceFromWorkflowAITraceEvent,
} from './legacy-model-reply-stream.js';

async function* events(items: readonly WorkflowAIStreamEvent[]): AsyncIterable<WorkflowAIStreamEvent> {
  for (const item of items) yield item;
}

describe('consumeLegacyModelReplyStream', () => {
  it('collects text, records reasoning, and streams non-started events', async () => {
    const traces: unknown[] = [];
    const streamed: WorkflowAIStreamEvent[] = [];
    const subAgentRun = { id: 'sub-1', reasoningStream: '' };
    const runs = {
      isCancelled: () => false,
      cancellationStep: () => ({ kind: 'continue_execution' }),
      appendSubAgentReasoning: (_client: unknown, run: typeof subAgentRun, text: string) => ({
        ...run,
        reasoningStream: `${run.reasoningStream}${text}`,
      }),
      emitRunTrace: (_client: unknown, trace: unknown) => traces.push(trace),
    };
    const publisher = {
      streamEvent: (_client: unknown, event: WorkflowAIStreamEvent) => streamed.push(event),
    };

    const result = await consumeLegacyModelReplyStream({
      events: events([
        { type: 'started' },
        { type: 'reasoning_summary_delta', text: 'thinking' },
        { type: 'text_delta', text: 'hel' },
        { type: 'text_delta', text: 'lo' },
        { type: 'completed', text: 'hello!' },
      ]),
      client: {} as never,
      runs: runs as never,
      publisher: publisher as never,
      orchestratorRun: { id: 'orc-1' } as never,
      subAgentRun: subAgentRun as never,
      requestRef: { id: 'req-1' } as never,
    });

    expect(result).toMatchObject({
      cancelled: false,
      reply: 'hello!',
      subAgentRun: { reasoningStream: 'thinking' },
    });
    expect(traces).toEqual([
      expect.objectContaining({
        runId: 'sub-1',
        type: 'reasoning_delta',
        summary: 'thinking',
      }),
    ]);
    expect(streamed.map(event => event.type)).toEqual([
      'reasoning_summary_delta',
      'text_delta',
      'text_delta',
    ]);
  });

  it('can project workflow trace events into run trace events', async () => {
    const traces: unknown[] = [];
    const runs = {
      isCancelled: () => false,
      cancellationStep: () => ({ kind: 'continue_execution' }),
      appendSubAgentReasoning: (_client: unknown, run: unknown) => run,
      emitRunTrace: (_client: unknown, trace: unknown) => traces.push(trace),
    };

    await consumeLegacyModelReplyStream({
      events: events([
        {
          type: 'trace_event',
          event: {
            type: 'tool',
            toolName: 'read_file',
            status: 'running',
          },
        },
      ]),
      client: {} as never,
      runs: runs as never,
      publisher: { streamEvent: () => undefined } as never,
      orchestratorRun: { id: 'orc-1' } as never,
      subAgentRun: { id: 'sub-1' } as never,
      requestRef: { id: 'req-1' } as never,
      projectTraceEvents: true,
    });

    expect(traces).toEqual([
      expect.objectContaining({
        runId: 'sub-1',
        type: 'tool_call',
        status: 'running',
      }),
    ]);
  });
});

describe('runTraceFromWorkflowAITraceEvent', () => {
  it('maps workflow event kinds to run trace kinds', () => {
    expect(runTraceFromWorkflowAITraceEvent({ id: 'sub-1' } as never, {
      type: 'file',
      action: 'edited',
      count: 1,
    })).toMatchObject({ type: 'file_edit' });
    expect(runTraceFromWorkflowAITraceEvent({ id: 'sub-1' } as never, {
      type: 'web',
      action: 'fetched',
      url: 'https://example.com',
      status: 'success',
    })).toMatchObject({ type: 'web_fetch' });
  });
});
