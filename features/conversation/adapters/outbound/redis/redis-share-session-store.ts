import type { AdjustmentResponse } from '../../../domain/execution/adjustment-surface.js';
import type { EngineShareSessionRecorder } from '../engine/create-engine-adjustment-resolver.js';

// Redis 클라이언트 최소 인터페이스 — ioredis / node-redis 양쪽에서 duck-type 호환된다.
export type RedisClientLike = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<unknown>;
  rpush(key: string, ...values: string[]): Promise<unknown>;
  lrange(key: string, start: number, stop: number): Promise<string[]>;
};

export type RedisFeedbackEntry = {
  adjustmentRequestId: string;
  responderId: string;
  response: AdjustmentResponse;
  recordedAt: string; // ISO 8601 — JSON serialisation
};

// Phase 5: InMemoryShareSessionStore의 Redis 대체 구현체.
// recordFeedback / getFeedback 은 동기 인터페이스를 유지하기 위해
// write-through 방식의 로컬 캐시를 함께 사용한다.
// 비동기 Redis flush 는 fire-and-forget으로 수행된다.
export class RedisShareSessionStore implements EngineShareSessionRecorder {
  private readonly cache = new Map<string, RedisFeedbackEntry[]>();

  constructor(private readonly redis: RedisClientLike) {}

  recordFeedback(input: {
    adjustmentRequestId: string;
    responderId: string;
    response: AdjustmentResponse;
  }): void {
    const entry: RedisFeedbackEntry = {
      ...input,
      recordedAt: new Date().toISOString(),
    };
    const existing = this.cache.get(input.adjustmentRequestId) ?? [];
    this.cache.set(input.adjustmentRequestId, [...existing, entry]);

    // fire-and-forget: Redis list에 항목 추가
    void this.redis.rpush(
      `session:${input.adjustmentRequestId}`,
      JSON.stringify(entry),
    );
  }

  getFeedback(adjustmentRequestId: string): RedisFeedbackEntry[] {
    // 로컬 캐시 우선 반환 — 캐시 미스 시 동기 인터페이스 제약으로 빈 배열 반환
    return this.cache.get(adjustmentRequestId) ?? [];
  }

  async warmUp(adjustmentRequestId: string): Promise<void> {
    if (this.cache.has(adjustmentRequestId)) return;
    const raw = await this.redis.lrange(`session:${adjustmentRequestId}`, 0, -1);
    const entries = raw.map(s => JSON.parse(s) as RedisFeedbackEntry);
    this.cache.set(adjustmentRequestId, entries);
  }
}
