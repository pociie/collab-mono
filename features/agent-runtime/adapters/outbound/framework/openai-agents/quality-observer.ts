import { addTraceProcessor } from '@openai/agents';
import type { TracingProcessor } from '@openai/agents';
import type { Span, SpanData, FunctionSpanData, HandoffSpanData, GuardrailSpanData, GenerationSpanData } from '@openai/agents';
import type { Trace } from '@openai/agents';
import type { WorkflowObservation } from '../../../../domain/quality/workflow-observation.js';
import type { ObservationBuilder } from './types.js';

const isFunctionSpan = (data: SpanData): data is FunctionSpanData =>
  data.type === 'function';
const isHandoffSpan = (data: SpanData): data is HandoffSpanData =>
  data.type === 'handoff';
const isGuardrailSpan = (data: SpanData): data is GuardrailSpanData =>
  data.type === 'guardrail';
const isGenerationSpan = (data: SpanData): data is GenerationSpanData =>
  data.type === 'generation';

// ISO 문자열 → ms 변환 (span.startedAt / span.endedAt)
const isoToMs = (iso: string | null): number | null =>
  iso ? new Date(iso).getTime() : null;

// runId → declarationId 매핑 (run 시작 전 registerPendingRun으로 등록)
// engine factory가 run() 호출 직전에 등록하고, onTraceStart에서 소비한다
const pendingRuns = new Map<string, string>();

// run() 호출 전에 traceId(=runId)와 declarationId를 매핑 등록
export const registerPendingRun = (runId: string, declarationId: string): void => {
  pendingRuns.set(runId, declarationId);
};

// TracingProcessor 구현 — SDK 실행 span을 WorkflowObservation으로 변환
export const createQualityObserver = (
  onObservation: (obs: WorkflowObservation) => void,
): TracingProcessor => {
  const builders = new Map<string, ObservationBuilder>();

  const getOrCreate = (traceId: string): ObservationBuilder => {
    if (!builders.has(traceId)) {
      builders.set(traceId, {
        runId: traceId,
        declarationId: '',
        capturedAt: new Date(),
        agentTurns: 0,
        toolCalls: 0,
        failedToolCalls: 0,
        handoffs: 0,
        guardrailRejections: 0,
        totalTokens: 0,
        durationMs: 0,
        reasoningSteps: 0,
        outcome: 'completed',
      });
    }
    return builders.get(traceId)!;
  };

  return {
    async onTraceStart(trace: Trace): Promise<void> {
      // pendingRuns에 등록된 declarationId가 있으면 builder에 바인딩
      const builder = getOrCreate(trace.traceId);
      const declarationId = pendingRuns.get(trace.traceId);
      if (declarationId) {
        builder.declarationId = declarationId;
        pendingRuns.delete(trace.traceId);
      }
    },

    async onTraceEnd(trace: Trace): Promise<void> {
      const builder = builders.get(trace.traceId);
      if (!builder || !builder.declarationId) {
        builders.delete(trace.traceId);
        return;
      }

      const obs: WorkflowObservation = {
        runId:         builder.runId,
        declarationId: builder.declarationId,
        capturedAt:    builder.capturedAt,
        spans: {
          agentTurns:          builder.agentTurns,
          toolCalls:           builder.toolCalls,
          failedToolCalls:     builder.failedToolCalls,
          handoffs:            builder.handoffs,
          guardrailRejections: builder.guardrailRejections,
          totalTokens:         builder.totalTokens,
          durationMs:          builder.durationMs,
          reasoningSteps:      builder.reasoningSteps,
        },
        outcome: builder.outcome,
      };

      builders.delete(trace.traceId);
      onObservation(obs);
    },

    async onSpanStart(_span: Span<SpanData>): Promise<void> {},

    async onSpanEnd(span: Span<SpanData>): Promise<void> {
      const data    = span.spanData;
      const traceId = span.traceId;
      const builder = getOrCreate(traceId);

      if (data.type === 'agent') {
        builder.agentTurns += 1;
        const startMs = isoToMs(span.startedAt);
        const endMs   = isoToMs(span.endedAt);
        if (startMs !== null && endMs !== null) {
          builder.durationMs += endMs - startMs;
        }
      } else if (isGenerationSpan(data)) {
        const usage = data.usage;
        if (usage) {
          builder.totalTokens += (usage.input_tokens ?? 0) + (usage.output_tokens ?? 0);
        }
      } else if (isFunctionSpan(data)) {
        builder.toolCalls += 1;
        // FunctionSpanData には error フィールドがないため Span レベルの error で判定
        const spanWithError = span as unknown as { error?: { message?: string } };
        if (spanWithError.error) builder.failedToolCalls += 1;
      } else if (isHandoffSpan(data)) {
        builder.handoffs += 1;
      } else if (isGuardrailSpan(data)) {
        if (data.triggered) builder.guardrailRejections += 1;
      }
    },

    async shutdown(): Promise<void> {},
    async forceFlush(): Promise<void> {},
  };
};

export const registerQualityObserver = (
  onObservation: (obs: WorkflowObservation) => void,
): TracingProcessor => {
  const observer = createQualityObserver(onObservation);
  addTraceProcessor(observer);
  return observer;
};
