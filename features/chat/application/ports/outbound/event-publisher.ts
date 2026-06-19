export type DomainEvent = { kind: string };

export interface EventPublisher {
  publish(event: DomainEvent): void;
}
