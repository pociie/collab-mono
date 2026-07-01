import type { AdjustmentResolver } from '../../../application/ports/outbound/workflow-registry.js';
import type { AdjustmentResponse } from '../../../domain/execution/adjustment-surface.js';

export type EngineShareSessionRecorder = {
  recordFeedback(input: {
    adjustmentRequestId: string;
    responderId: string;
    response: AdjustmentResponse;
  }): void;
};

/**
 * engine의 ShareSession에 조정 응답을 기록하는 AdjustmentResolver 구현체.
 * 실제 engine 서비스 연동은 EngineShareSessionRecorder 포트를 통해 주입된다.
 */
export const createEngineAdjustmentResolver = (
  recorder: EngineShareSessionRecorder,
): AdjustmentResolver => ({
  resolve({ adjustmentId, response, responderId }) {
    recorder.recordFeedback({
      adjustmentRequestId: adjustmentId,
      responderId,
      response,
    });
  },
});
