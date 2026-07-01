import {
  Boundary,
} from './boundary.js';
import type {
  GrantKind,
} from './grant.js';

export interface BoundarySource {
  readonly workspacePath?: string;
  readonly sandboxMode?: string;
  readonly allowedGrantKinds?: readonly GrantKind[];
}

export interface BoundaryPreparation {
  prepare(source: BoundarySource): Boundary;
}

export class DefaultBoundaryPreparation implements BoundaryPreparation {
  prepare(source: BoundarySource): Boundary {
    if (source.allowedGrantKinds) {
      return Boundary.permitKinds({
        allowedGrantKinds: source.allowedGrantKinds,
        workspacePath: source.workspacePath,
        sandboxMode: source.sandboxMode,
      });
    }

    return Boundary.unrestricted({
      workspacePath: source.workspacePath,
      sandboxMode: source.sandboxMode,
    });
  }
}
