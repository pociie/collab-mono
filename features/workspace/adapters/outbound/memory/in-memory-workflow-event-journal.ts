import type { WorkflowEventJournal } from '../../../application/ports/outbound/workflow-event-journal.js';
import type { AdjustmentSettledPayload } from '../../../application/ports/inbound/workflow-event-listener.js';

export class InMemoryWorkflowEventJournal implements WorkflowEventJournal {
  // workflowId가 있는 항목은 workflowId 키로 분류
  private readonly byWorkflow = new Map<string, AdjustmentSettledPayload[]>();
  // workflowId 없이 도착한 항목 (광역 보관)
  private readonly unkeyed: AdjustmentSettledPayload[] = [];

  append(entry: AdjustmentSettledPayload): void {
    if (entry.workflowId) {
      const existing = this.byWorkflow.get(entry.workflowId) ?? [];
      this.byWorkflow.set(entry.workflowId, [...existing, entry]);
    } else {
      this.unkeyed.push(entry);
    }
  }

  getAll(workflowId?: string): readonly AdjustmentSettledPayload[] {
    if (workflowId !== undefined) {
      return this.byWorkflow.get(workflowId) ?? [];
    }
    return [...this.unkeyed, ...[...this.byWorkflow.values()].flat()];
  }

  flush(workflowId?: string): AdjustmentSettledPayload[] {
    if (workflowId !== undefined) {
      const flushed = [...(this.byWorkflow.get(workflowId) ?? [])];
      this.byWorkflow.delete(workflowId);
      return flushed;
    }
    const flushed = [
      ...this.unkeyed,
      ...[...this.byWorkflow.values()].flat(),
    ];
    this.byWorkflow.clear();
    this.unkeyed.length = 0;
    return flushed;
  }
}
