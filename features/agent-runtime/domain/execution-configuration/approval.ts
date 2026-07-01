import {
  GrantRef,
  type GrantRefSnapshot,
} from './grant.js';
import {
  ApprovalExposure,
} from './approval-exposure.js';

export interface ApprovalSnapshot {
  readonly id: string;
  readonly grantRef: GrantRefSnapshot;
  readonly reason: string;
  readonly granted: boolean;
}

export class Approval {
  private grantedValue: boolean;

  private constructor(
    private readonly idValue: string,
    private readonly grantRefValue: GrantRef,
    private readonly reasonValue: string,
    granted: boolean,
  ) {
    this.grantedValue = granted;
  }

  static of(input: {
    readonly id: string;
    readonly grantRef: GrantRef;
    readonly reason: string;
    readonly granted?: boolean;
  }): Approval {
    const id = input.id.trim();
    const reason = input.reason.trim();
    if (!id) {
      throw new Error('Configuration approval id is required.');
    }
    if (!reason) {
      throw new Error('Configuration approval reason is required.');
    }
    return new Approval(id, input.grantRef, reason, input.granted ?? false);
  }

  static fromSnapshot(snapshot: ApprovalSnapshot): Approval {
    return new Approval(
      snapshot.id,
      GrantRef.fromSnapshot(snapshot.grantRef),
      snapshot.reason,
      snapshot.granted,
    );
  }

  grantRef(): GrantRef {
    return this.grantRefValue;
  }

  isGranted(): boolean {
    return this.grantedValue;
  }

  openExposure(): ApprovalExposure {
    return this.isGranted()
      ? ApprovalExposure.none()
      : ApprovalExposure.required(this.reasonValue);
  }

  grant(): void {
    this.grantedValue = true;
  }

  snapshot(): ApprovalSnapshot {
    return {
      id: this.idValue,
      grantRef: this.grantRefValue.snapshot(),
      reason: this.reasonValue,
      granted: this.grantedValue,
    };
  }
}
