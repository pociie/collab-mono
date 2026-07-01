import {
  ApprovalExposure,
} from './approval-exposure.js';

export type GrantKind =
  | 'tool'
  | 'skill'
  | 'mcp'
  | 'assistant_hook'
  | 'runtime_policy_hook';

export interface GrantRefSnapshot {
  readonly id: string;
}

export class GrantRef {
  private constructor(private readonly value: string) {}

  static of(id: string): GrantRef {
    const normalized = id.trim();
    if (!normalized) {
      throw new Error('Configuration grant reference id is required.');
    }
    return new GrantRef(normalized);
  }

  static fromSnapshot(snapshot: GrantRefSnapshot): GrantRef {
    return GrantRef.of(snapshot.id);
  }

  equals(other: GrantRef): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }

  snapshot(): GrantRefSnapshot {
    return { id: this.value };
  }
}

export interface GrantSnapshot {
  readonly id: GrantRefSnapshot;
  readonly kind: GrantKind;
  readonly name: string;
  readonly capability?: string;
  readonly requiresApproval: boolean;
}

export class Grant {
  private constructor(
    private readonly id: GrantRef,
    private readonly kindValue: GrantKind,
    private readonly nameValue: string,
    private readonly capabilityValue: string | undefined,
    private readonly requiresApprovalValue: boolean,
  ) {}

  static of(input: {
    readonly id: string;
    readonly kind: GrantKind;
    readonly name: string;
    readonly capability?: string;
    readonly requiresApproval?: boolean;
  }): Grant {
    const name = input.name.trim();
    if (!name) {
      throw new Error('Configuration grant name is required.');
    }
    return new Grant(
      GrantRef.of(input.id),
      input.kind,
      name,
      input.capability,
      input.requiresApproval ?? false,
    );
  }

  static fromSnapshot(snapshot: GrantSnapshot): Grant {
    return new Grant(
      GrantRef.fromSnapshot(snapshot.id),
      snapshot.kind,
      snapshot.name,
      snapshot.capability,
      snapshot.requiresApproval,
    );
  }

  ref(): GrantRef {
    return this.id;
  }

  kind(): GrantKind {
    return this.kindValue;
  }

  requiresApproval(): boolean {
    return this.approvalExposure().required();
  }

  approvalExposure(): ApprovalExposure {
    return this.requiresApprovalValue
      ? ApprovalExposure.required(`${this.ref().toString()} requires approval before runtime execution.`)
      : ApprovalExposure.none();
  }

  snapshot(): GrantSnapshot {
    return {
      id: this.id.snapshot(),
      kind: this.kindValue,
      name: this.nameValue,
      capability: this.capabilityValue,
      requiresApproval: this.requiresApprovalValue,
    };
  }
}
