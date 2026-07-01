import { describe, expect, it } from 'vitest';
import type {
  AgentRuntimeDriverEvent,
} from '@collab/feature-agent-runtime/read-model';
import {
  consumeUnifiedRuntimeTextStream,
} from './unified-runtime-text-stream.js';

async function* events(items: readonly AgentRuntimeDriverEvent[]): AsyncIterable<AgentRuntimeDriverEvent> {
  for (const item of items) yield item;
}

describe('consumeUnifiedRuntimeTextStream', () => {
  it('projects unified runtime events into run traces and client stream events', async () => {
    const traces: unknown[] = [];
    const streamed: unknown[] = [];
    const deltas: unknown[] = [];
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
      streamEvent: (_client: unknown, event: unknown) => streamed.push(event),
      replyDelta: (_client: unknown, event: unknown) => deltas.push(event),
    };

    const result = await consumeUnifiedRuntimeTextStream({
      events: events([
        { type: 'driver_selected', surface: 'local_cli', reason: 'configured' },
        {
          type: 'runtime_tools_projected',
          projection: {
            skills: [{ name: 'planning', status: 'enabled' }],
            mcps: [{ name: 'filesystem', status: 'requires_approval' }],
            nativeTools: [{ name: 'shell', status: 'enabled' }],
          },
        } as never,
        { type: 'reasoning_delta', text: 'thinking' },
        { type: 'text_delta', text: 'hello' },
        { type: 'output_created', output: { kind: 'text', content: 'hello world' } },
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
      reply: 'hello world',
      subAgentRun: { reasoningStream: 'thinking' },
    });
    expect(traces).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'context_assembly', summary: 'runtime driver=local_cli: configured' }),
      expect.objectContaining({ type: 'runtime_tools_projected', status: 'running' }),
      expect.objectContaining({ type: 'reasoning_delta', summary: 'thinking' }),
    ]));
    expect(streamed).toEqual([
      { type: 'reasoning_summary_delta', text: 'thinking' },
    ]);
    expect(deltas).toEqual([
      expect.objectContaining({ delta: 'hello' }),
    ]);
  });

  it('returns the collected reply when a run is cancelled mid-stream', async () => {
    let callCount = 0;
    const runs = {
      isCancelled: () => {
        callCount += 1;
        return callCount > 1;
      },
      cancellationStep: () => {
        callCount += 1;
        return callCount > 1
          ? { kind: 'stop_execution' }
          : { kind: 'continue_execution' };
      },
      appendSubAgentReasoning: (_client: unknown, run: unknown) => run,
      emitRunTrace: () => undefined,
    };

    const result = await consumeUnifiedRuntimeTextStream({
      events: events([
        { type: 'text_delta', text: 'partial' },
        { type: 'text_delta', text: ' ignored' },
      ]),
      client: {} as never,
      runs: runs as never,
      publisher: { streamEvent: () => undefined, replyDelta: () => undefined } as never,
      orchestratorRun: { id: 'orc-1' } as never,
      subAgentRun: { id: 'sub-1' } as never,
      requestRef: { id: 'req-1' } as never,
    });

    expect(result).toMatchObject({
      cancelled: true,
      reply: 'partial',
    });
  });
});
