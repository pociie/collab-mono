import type { AdjustmentResponse } from '../../../domain/execution/adjustment-surface.js';
import type { EngineShareSessionRecorder } from '../engine/create-engine-adjustment-resolver.js';

// @dapr/dapr DaprClient.state 와 duck-type 호환되는 최소 인터페이스.
export type DaprStateClientLike = {
  state: {
    save(storeName: string, stateObjects: Array<{ key: string; value: unknown }>): Promise<void>;
    get(storeName: string, key: string): Promise<unknown>;
  };
};

type FeedbackEntry = {
  adjustmentRequestId: string;
  responderId: string;
  response: AdjustmentResponse;
  recordedAt: string; // ISO 8601
};

// Phase 4: InMemoryShareSessionStore / RedisShareSessionStore 의 Dapr State Management 대체 구현체.
// 동기 인터페이스를 유지하기 위해 write-through 로컬 캐시를 사용한다.
// Dapr state 쓰기는 fire-and-forget으로 수행되고, 읽기는 캐시에서 반환한다.
export class DaprShareSessionStore implements EngineShareSessionRecorder {
  private readonly cache = new Map<string, FeedbackEntry[]>();

  constructor(
    private readonly dapr: DaprStateClientLike,
    private readonly storeName = 'statestore',
  ) {}

  recordFeedback(input: {
    adjustmentRequestId: string;
    responderId: string;
    response: AdjustmentResponse;
  }): void {
    const entry: FeedbackEntry = {
      ...input,
      recordedAt: new Date().toISOString(),
    };
    const existing = this.cache.get(input.adjustmentRequestId) ?? [];
    const updated = [...existing, entry];
    this.cache.set(input.adjustmentRequestId, updated);

    void this.dapr.state.save(this.storeName, [
      { key: `session:${input.adjustmentRequestId}`, value: updated },
    ]);
  }

  getFeedback(adjustmentRequestId: string): FeedbackEntry[] {
    return this.cache.get(adjustmentRequestId) ?? [];
  }

  async warmUp(adjustmentRequestId: string): Promise<void> {
    if (this.cache.has(adjustmentRequestId)) return;
    const raw = await this.dapr.state.get(
      this.storeName,
      `session:${adjustmentRequestId}`,
    );
    if (Array.isArray(raw)) {
      this.cache.set(adjustmentRequestId, raw as FeedbackEntry[]);
    }
  }
}
