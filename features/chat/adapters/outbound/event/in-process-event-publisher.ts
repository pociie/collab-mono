import type { EventPublisher, DomainEvent } from '../../../application/ports/outbound/event-publisher.js';
import type { WorkflowAdjustmentSettled } from '../../../domain/events/workflow-adjustment-settled.js';

type AnyHandler = (event: unknown) => void;

export class InProcessEventPublisher implements EventPublisher {
  private readonly handlers = new Map<string, AnyHandler[]>();

  on(kind: string, handler: AnyHandler): void {
    const existing = this.handlers.get(kind) ?? [];
    this.handlers.set(kind, [...existing, handler]);
  }

  onAdjustmentSettled(handler: (event: WorkflowAdjustmentSettled) => void): void {
    this.on('WorkflowAdjustmentSettled', handler as AnyHandler);
  }

  publish(event: DomainEvent): void {
    const handlers = this.handlers.get(event.kind) ?? [];
    handlers.forEach(h => h(event));
  }
}
