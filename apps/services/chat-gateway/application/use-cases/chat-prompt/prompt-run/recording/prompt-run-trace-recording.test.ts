import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunTraceRecording,
} from './prompt-run-trace-recording.js';

const client = { emit() {} };

describe('PromptRunTraceRecording', () => {
  it('assigns trace identity, persists it, and publishes it', () => {
    const store = {
      appendTrace: vi.fn(),
    };
    const publisher = {
      runTraceRecorded: vi.fn(),
    };
    const persistence = {
      appendTrace: vi.fn(),
    };
    const recording = PromptRunTraceRecording.from({
      store: store as never,
      publisher: publisher as never,
      persistence: persistence as never,
      traceId: () => 'trace-1',
      now: () => 1234,
    });

    const trace = recording.record(client, {
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'tool_call',
      status: 'running',
      summary: '도구 실행',
    });

    expect(trace).toEqual({
      id: 'trace-1',
      ts: 1234,
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'tool_call',
      status: 'running',
      summary: '도구 실행',
    });
    expect(store.appendTrace).toHaveBeenCalledWith(trace);
    expect(publisher.runTraceRecorded).toHaveBeenCalledWith(client, trace);
    expect(persistence.appendTrace).toHaveBeenCalledWith(trace);
  });
});
