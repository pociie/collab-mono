import type { Execution } from '../../../domain/execution/execution.js';
import type { ExecutionRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryExecutionRepository implements ExecutionRepository {
  private readonly store = new Map<string, Execution>();

  save(execution: Execution): void {
    this.store.set(execution.id, execution);
  }

  update(id: string, patch: object): void {
    const execution = this.store.get(id);
    if (!execution) throw new Error(`Execution not found: ${id}`);
    this.store.set(id, { ...execution, ...patch } as Execution);
  }

  findById(id: string): Execution | undefined {
    return this.store.get(id);
  }

  findByChannel(channelId: string): Execution[] {
    return [...this.store.values()].filter(e => e.channelId === channelId);
  }
}
