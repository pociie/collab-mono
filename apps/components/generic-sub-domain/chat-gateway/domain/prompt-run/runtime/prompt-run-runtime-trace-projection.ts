import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';
import type {
  PromptRunRuntimeDriverEvent,
  PromptRunUnifiedRuntimeStreamEvent,
  PromptRunWorkflowTraceEvent,
} from './prompt-run-runtime-stream-types.js';

export class PromptRunRuntimeTraceProjection {
  static modelStartedTrace(input: {
    readonly runId: string;
    readonly summary: string;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: input.summary,
    };
  }

  static reasoningDeltaTrace(input: {
    readonly runId: string;
    readonly text: string;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: 'reasoning_delta',
      status: 'running',
      summary: input.text.slice(0, 240),
    };
  }

  static workflowTraceEvent(input: {
    readonly runId: string;
    readonly event: PromptRunWorkflowTraceEvent;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: workflowTraceType(input.event),
      status: 'running',
      summary: JSON.stringify(input.event).slice(0, 240),
      detail: input.event,
    };
  }

  static runtimeDriverEvent(input: {
    readonly runId: string;
    readonly event: PromptRunRuntimeDriverEvent;
  }): PromptRunTraceIntent {
    const { event } = input;
    if (event.type === 'driver_selected') {
      return {
        runId: input.runId,
        runKind: 'sub_agent',
        type: 'context_assembly',
        status: 'success',
        summary: `runtime driver=${event.surface}: ${event.reason}`,
        detail: event,
      };
    }
    if (event.type === 'runtime_tools_projected') {
      const enabledMcpCount = event.projection.mcps.filter(item => item.status === 'enabled').length;
      const approvalMcpCount = event.projection.mcps.filter(item => item.status === 'requires_approval').length;
      return {
        runId: input.runId,
        runKind: 'sub_agent',
        type: 'runtime_tools_projected',
        status: approvalMcpCount > 0 ? 'running' : 'success',
        summary: `skills=${event.projection.skills.length}, mcp=${enabledMcpCount}, approval=${approvalMcpCount}, nativeTools=${event.projection.nativeTools.length}`,
        detail: event.projection,
      };
    }
    if (event.type === 'model_started') {
      return {
        runId: input.runId,
        runKind: 'sub_agent',
        type: 'model_started',
        status: 'running',
        summary: `${event.providerId}/${event.model} runtime driver가 응답을 생성하는 중입니다.`,
        detail: event,
      };
    }
    if (event.type === 'reasoning_delta') {
      return PromptRunRuntimeTraceProjection.reasoningDeltaTrace({
        runId: input.runId,
        text: event.text,
      });
    }
    if (event.type === 'tool_call') {
      return {
        runId: input.runId,
        runKind: 'sub_agent',
        type: 'tool_call',
        status: event.status,
        summary: `${event.toolName}:${event.status}`,
        detail: event.detail,
      };
    }
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: event.label,
      detail: event.detail,
    };
  }
}

export function isRuntimeDriverTraceEvent(
  event: PromptRunUnifiedRuntimeStreamEvent,
): event is PromptRunRuntimeDriverEvent {
  return (
    event.type === 'driver_selected' ||
    event.type === 'runtime_tools_projected' ||
    event.type === 'model_started' ||
    event.type === 'reasoning_delta' ||
    event.type === 'tool_call' ||
    event.type === 'model_trace'
  );
}

function workflowTraceType(
  event: PromptRunWorkflowTraceEvent,
): PromptRunTraceIntent['type'] {
  if (event.type === 'web') return 'web_fetch';
  if (event.type === 'tool') return 'tool_call';
  if (event.type === 'file') return 'file_edit';
  return 'model_started';
}
