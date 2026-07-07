import type { HarnessConfig } from '../../../domain/harness/harness-config.js';
import type { HarnessConfigRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryHarnessConfigRepository implements HarnessConfigRepository {
  private readonly store = new Map<string, HarnessConfig>();

  findByTeam(teamId: string): HarnessConfig | undefined {
    return [...this.store.values()].find(c => c.teamId === teamId);
  }

  save(config: HarnessConfig): void {
    this.store.set(config.id, config);
  }
}
