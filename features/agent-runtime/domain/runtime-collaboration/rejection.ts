import type {
  DynamicWorkflowRejectedOption,
} from '../workflow-declaration/index.js';

export type RejectionSnapshot = DynamicWorkflowRejectedOption;

export class Rejection {
  private constructor(private readonly snapshot: RejectionSnapshot) {
    if (!snapshot.role.trim()) {
      throw new Error('Collaboration rejection role cannot be empty.');
    }
    if (!snapshot.reason.trim()) {
      throw new Error('Collaboration rejection reason cannot be empty.');
    }
  }

  static because(snapshot: RejectionSnapshot): Rejection {
    return new Rejection({ ...snapshot });
  }

  static rehydrate(snapshot: RejectionSnapshot): Rejection {
    return new Rejection({ ...snapshot });
  }

  toSnapshot(): RejectionSnapshot {
    return { ...this.snapshot };
  }
}

