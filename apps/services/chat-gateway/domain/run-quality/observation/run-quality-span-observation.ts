import type { WorkflowObservation } from '../snapshot/run-quality-runtime-snapshots.js';
import type {
  RunQualityTrace,
} from './run-quality-observation-types.js';

export function spansFor(input: {
  readonly traces: readonly RunQualityTrace[];
  readonly agentTurns: number;
  readonly startedAt: number;
  readonly completedAt: number;
  readonly guardrailRejections?: number;
}): WorkflowObservation['spans'] {
  return {
    agentTurns: input.agentTurns,
    toolCalls: input.traces.filter(trace => trace.type === 'tool_call' || trace.type === 'web_fetch').length,
    failedToolCalls: input.traces.filter(trace => (
      (trace.type === 'tool_call' || trace.type === 'web_fetch') && trace.status === 'failed'
    )).length,
    handoffs: input.traces.filter(trace => trace.type === 'handoff').length,
    guardrailRejections: input.guardrailRejections ?? input.traces.filter(trace => (
      (trace.type === 'confidence' || trace.type === 'guardrail') && trace.status === 'failed'
    )).length,
    totalTokens: 0,
    durationMs: Math.max(0, input.completedAt - input.startedAt),
    reasoningSteps: input.traces.filter(trace => trace.type === 'reasoning_delta').length,
  };
}
