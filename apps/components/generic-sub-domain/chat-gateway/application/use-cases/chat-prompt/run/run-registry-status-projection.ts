import type {
  WorkspaceEditApprovalRequest,
} from '../../../../domain/prompt-run/index.js';
import type {
  RunQualityObserver,
} from '../../../ports/outbound/run/run-quality-observer.js';
import type {
  PromptRunPublicStatusViewSnapshot,
  RunStatusSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  RunStore,
} from '../../../ports/outbound/run/run-store.js';

export interface RunRegistryStatusProjectionPorts {
  readonly store: RunStore;
  readonly qualityObserver: RunQualityObserver;
}

export class RunRegistryStatusProjection {
  private constructor(private readonly ports: RunRegistryStatusProjectionPorts) {}

  static from(ports: RunRegistryStatusProjectionPorts): RunRegistryStatusProjection {
    return new RunRegistryStatusProjection(ports);
  }

  statusSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]): RunStatusSnapshot {
    return {
      ...this.ports.store.statusSnapshot(pendingApprovals),
      quality: this.ports.qualityObserver.qualitySnapshot(),
    };
  }

  publicStatusView(snapshot: RunStatusSnapshot): PromptRunPublicStatusViewSnapshot {
    return this.ports.store.publicStatusView(snapshot);
  }
}
