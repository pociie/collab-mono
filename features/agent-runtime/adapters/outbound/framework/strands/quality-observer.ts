import type { AgentStreamEvent } from '@strands-agents/sdk';
import type { WorkflowObservation } from '../../../../domain/quality/workflow-observation.js';

type ObservationAccumulator = {
  declarationId: string;
  capturedAt: Date;
  startMs: number;
  agentTurns: number;
  toolCalls: number;
  failedToolCalls: number;
  handoffs: number;
  guardrailRejections: number;
  totalTokens: number;
  reasoningSteps: number;
  outcome: WorkflowObservation['outcome'];
};

const makeAccumulator = (declarationId: string): ObservationAccumulator => ({
  declarationId,
  capturedAt: new Date(),
  startMs: Date.now(),
  agentTurns: 0,
  toolCalls: 0,
  failedToolCalls: 0,
  handoffs: 0,
  guardrailRejections: 0,
  totalTokens: 0,
  reasoningSteps: 0,
  outcome: 'completed',
});

// AsyncGenerator<AgentStreamEvent>를 감싸 ObservationAccumulator에 누적
// 완료 시 onObservation() 호출 (RecordWorkflowObservation use case 트리거)
export async function* observeStrandsWorkflow(
  gen: AsyncGenerator<AgentStreamEvent>,
  declarationId: string,
  runId: string,
  onObservation: (obs: WorkflowObservation) => void,
): AsyncGenerator<AgentStreamEvent> {
  const acc = makeAccumulator(declarationId);

  try {
    for await (const event of gen) {
      // 이벤트 타입별 누적
      switch (event.type) {
        case 'afterInvocationEvent':
          acc.agentTurns += 1;
          break;

        case 'toolResultEvent': {
          acc.toolCalls += 1;
          const result = (event as unknown as { result?: { status?: string } }).result;
          if (result?.status === 'error') acc.failedToolCalls += 1;
          break;
        }

        case 'contentBlockEvent': {
          // 토큰 수 추정 (Strands SDK는 직접 토큰 수를 제공하지 않을 수 있음)
          const block = (event as unknown as { contentBlock?: { text?: string } }).contentBlock;
          if (block?.text) {
            acc.totalTokens += Math.ceil(block.text.length / 4);
          }
          break;
        }

        case 'modelStreamUpdateEvent': {
          const streamEvent = (event as unknown as { event?: { type?: string; delta?: { text?: string } } }).event;
          if (streamEvent?.delta?.text) {
            acc.totalTokens += Math.ceil(streamEvent.delta.text.length / 4);
          }
          break;
        }
      }

      yield event;
    }
  } catch (err) {
    acc.outcome = 'error';
    throw err;
  } finally {
    const durationMs = Date.now() - acc.startMs;
    const obs: WorkflowObservation = {
      runId,
      declarationId: acc.declarationId,
      capturedAt: acc.capturedAt,
      spans: {
        agentTurns:          acc.agentTurns,
        toolCalls:           acc.toolCalls,
        failedToolCalls:     acc.failedToolCalls,
        handoffs:            acc.handoffs,
        guardrailRejections: acc.guardrailRejections,
        totalTokens:         acc.totalTokens,
        durationMs,
        reasoningSteps:      acc.reasoningSteps,
      },
      outcome: acc.outcome,
    };
    onObservation(obs);
  }
}
