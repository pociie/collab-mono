import type { SessionHandoffAggregateSnapshot } from '../../../domain/session-handoff/index.js';

export interface SessionHandoffRepository {
  findById(handoffId: string): Promise<SessionHandoffAggregateSnapshot | null>;
  save(snapshot: SessionHandoffAggregateSnapshot, expectedVersion: number): Promise<void>;
}
