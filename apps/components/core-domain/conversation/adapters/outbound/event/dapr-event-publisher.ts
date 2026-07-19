import type { EventPublisher, DomainEvent } from '../../../application/ports/outbound/event-publisher.js';

// @dapr/dapr DaprClient.pubsub 와 duck-type 호환되는 최소 인터페이스.
// 실제 DaprClient 인스턴스를 그대로 전달하거나 테스트용 mock으로 교체할 수 있다.
export type DaprPubSubClientLike = {
  pubsub: {
    publish(pubsubName: string, topic: string, data: unknown): Promise<unknown>;
  };
};

export class DaprEventPublisher implements EventPublisher {
  constructor(
    private readonly dapr: DaprPubSubClientLike,
    private readonly pubsubName = 'pubsub',
    private readonly topic = 'workflow-events',
  ) {}

  publish(event: DomainEvent): void {
    // fire-and-forget: Dapr Pub/Sub는 비동기이므로 void 처리
    void this.dapr.pubsub.publish(this.pubsubName, this.topic, event);
  }
}
