import type {
  ApprovalSnapshot,
} from './approval.js';
import type {
  BoundarySnapshot,
} from './boundary.js';
import type {
  ContractSnapshot,
} from './contract.js';
import type {
  GrantSnapshot,
} from './grant.js';

export type ExecutionSurface = 'sdk' | 'cli' | 'workflow_ai_client';

export interface ProjectionSnapshot {
  readonly surface: ExecutionSurface;
  readonly grants: readonly GrantSnapshot[];
  readonly approvals: readonly ApprovalSnapshot[];
  readonly boundary: BoundarySnapshot;
  readonly contract: ContractSnapshot;
}

export class Projection {
  private constructor(private readonly props: ProjectionSnapshot) {}

  static from(snapshot: ProjectionSnapshot): Projection {
    return new Projection({
      surface: snapshot.surface,
      grants: snapshot.grants.map(grant => ({
        ...grant,
        id: { ...grant.id },
      })),
      approvals: snapshot.approvals.map(approval => ({
        ...approval,
        grantRef: { ...approval.grantRef },
      })),
      boundary: {
        ...snapshot.boundary,
        allowedGrantKinds: [...snapshot.boundary.allowedGrantKinds],
      },
      contract: { ...snapshot.contract },
    });
  }

  snapshot(): ProjectionSnapshot {
    return Projection.from(this.props).props;
  }
}
