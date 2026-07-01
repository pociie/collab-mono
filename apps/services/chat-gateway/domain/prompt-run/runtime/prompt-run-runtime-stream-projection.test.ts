import { describe, expect, it } from 'vitest';
import {
  PromptRunRuntimeStreamProjection,
} from '../index.js';

describe('PromptRunRuntimeStreamProjection', () => {
  it('projects runtime model start traces', () => {
    expect(PromptRunRuntimeStreamProjection.modelStartedTrace({
      runId: 'sub-1',
      summary: 'Companion agent is starting.',
    })).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: 'Companion agent is starting.',
    });
  });

  it('projects workflow trace event kinds into prompt run trace kinds', () => {
    expect(PromptRunRuntimeStreamProjection.workflowTraceEvent({
      runId: 'sub-1',
      event: {
        type: 'file',
        action: 'edited',
        count: 1,
      },
    })).toMatchObject({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'file_edit',
      status: 'running',
    });
    expect(PromptRunRuntimeStreamProjection.workflowTraceEvent({
      runId: 'sub-1',
      event: {
        type: 'web',
        action: 'fetched',
        url: 'https://example.com',
        status: 'success',
      },
    })).toMatchObject({
      type: 'web_fetch',
    });
  });

  it('projects unified runtime driver selection and tools as run traces', () => {
    expect(PromptRunRuntimeStreamProjection.runtimeDriverEvent({
      runId: 'sub-1',
      event: {
        type: 'driver_selected',
        surface: 'local_cli',
        reason: 'configured',
      },
    })).toMatchObject({
      type: 'context_assembly',
      status: 'success',
      summary: 'runtime driver=local_cli: configured',
    });
    expect(PromptRunRuntimeStreamProjection.runtimeDriverEvent({
      runId: 'sub-1',
      event: {
        type: 'runtime_tools_projected',
        projection: {
          skills: [{ name: 'planning' }],
          mcps: [{ name: 'filesystem', status: 'requires_approval' }],
          nativeTools: [{ name: 'shell' }],
        },
      },
    })).toMatchObject({
      type: 'runtime_tools_projected',
      status: 'running',
      summary: 'skills=1, mcp=0, approval=1, nativeTools=1',
    });
  });

  it('projects runtime reasoning, tool calls, and model traces', () => {
    expect(PromptRunRuntimeStreamProjection.runtimeDriverEvent({
      runId: 'sub-1',
      event: {
        type: 'reasoning_delta',
        text: 'thinking',
      },
    })).toMatchObject({
      type: 'reasoning_delta',
      summary: 'thinking',
    });
    expect(PromptRunRuntimeStreamProjection.runtimeDriverEvent({
      runId: 'sub-1',
      event: {
        type: 'tool_call',
        toolName: 'read_file',
        status: 'success',
        detail: { path: 'src/app.ts' },
      },
    })).toMatchObject({
      type: 'tool_call',
      status: 'success',
      summary: 'read_file:success',
    });
    expect(PromptRunRuntimeStreamProjection.runtimeDriverEvent({
      runId: 'sub-1',
      event: {
        type: 'model_trace',
        label: 'raw model event',
      },
    })).toMatchObject({
      type: 'model_started',
      summary: 'raw model event',
    });
  });

  it('projects unified runtime stream events into prompt-run stream steps', () => {
    expect(PromptRunRuntimeStreamProjection.unifiedRuntimeStreamStep({
      runId: 'sub-1',
      event: {
        type: 'reasoning_delta',
        text: 'thinking',
      },
    })).toEqual({
      trace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'reasoning_delta',
        status: 'running',
        summary: 'thinking',
      },
      reasoningText: 'thinking',
      clientStreamEvent: {
        type: 'reasoning_summary_delta',
        text: 'thinking',
      },
    });

    expect(PromptRunRuntimeStreamProjection.unifiedRuntimeStreamStep({
      runId: 'sub-1',
      event: {
        type: 'text_delta',
        text: 'hello',
      },
    })).toEqual({
      replyDelta: 'hello',
    });

    expect(PromptRunRuntimeStreamProjection.unifiedRuntimeStreamStep({
      runId: 'sub-1',
      event: {
        type: 'output_created',
        output: {
          kind: 'structured',
          value: { ok: true },
        },
      },
    })).toEqual({
      completedReply: '{"ok":true}',
    });
  });

  it('projects WorkflowAI stream events into prompt-run stream steps', () => {
    expect(PromptRunRuntimeStreamProjection.workflowAIStreamStep({
      runId: 'sub-1',
      event: {
        type: 'text_delta',
        text: 'hel',
      },
    })).toEqual({
      replyDelta: 'hel',
      clientStreamEvent: {
        type: 'text_delta',
        text: 'hel',
      },
    });

    expect(PromptRunRuntimeStreamProjection.workflowAIStreamStep({
      runId: 'sub-1',
      event: {
        type: 'completed',
        text: 'hello',
      },
    })).toEqual({
      completedReply: 'hello',
    });

    expect(PromptRunRuntimeStreamProjection.workflowAIStreamStep({
      runId: 'sub-1',
      projectTraceEvents: true,
      event: {
        type: 'trace_event',
        event: {
          type: 'tool',
          toolName: 'read_file',
          status: 'running',
        },
      },
    })).toMatchObject({
      trace: {
        runId: 'sub-1',
        type: 'tool_call',
        status: 'running',
      },
      clientStreamEvent: {
        type: 'trace_event',
      },
    });
  });
});
