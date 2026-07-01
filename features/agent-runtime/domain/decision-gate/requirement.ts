export type RequirementKind =
  | 'approval'
  | 'review'
  | 'negotiation'
  | 'revision'
  | 'evidence';

export interface RequirementRefSnapshot {
  readonly id: string;
}

export class RequirementRef {
  private constructor(private readonly value: string) {}

  static of(id: string): RequirementRef {
    const normalized = id.trim();
    if (!normalized) {
      throw new Error('Gate requirement reference id is required.');
    }
    return new RequirementRef(normalized);
  }

  static fromSnapshot(snapshot: RequirementRefSnapshot): RequirementRef {
    return RequirementRef.of(snapshot.id);
  }

  equals(other: RequirementRef): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }

  snapshot(): RequirementRefSnapshot {
    return { id: this.value };
  }
}

export interface RequirementSnapshot {
  readonly id: RequirementRefSnapshot;
  readonly kind: RequirementKind;
  readonly summary: string;
  readonly blocking: boolean;
  readonly satisfied: boolean;
}

export interface RequirementFulfillmentSnapshot {
  readonly summary: string;
  readonly blocking: boolean;
  readonly satisfied: boolean;
  readonly openBlocking: boolean;
}

export class RequirementFulfillment {
  private constructor(private readonly value: RequirementFulfillmentSnapshot) {}

  static fromRequirement(requirement: Requirement): RequirementFulfillment {
    return RequirementFulfillment.fromSnapshot(requirement.snapshot());
  }

  static fromSnapshot(snapshot: RequirementSnapshot): RequirementFulfillment {
    return new RequirementFulfillment({
      summary: snapshot.summary,
      blocking: snapshot.blocking,
      satisfied: snapshot.satisfied,
      openBlocking: snapshot.blocking && !snapshot.satisfied,
    });
  }

  blocks(): boolean {
    return this.value.blocking;
  }

  isSatisfied(): boolean {
    return this.value.satisfied;
  }

  isOpenBlocking(): boolean {
    return this.value.openBlocking;
  }

  summary(): string {
    return this.value.summary;
  }

  snapshot(): RequirementFulfillmentSnapshot {
    return { ...this.value };
  }
}

export class RequirementFulfillmentSet {
  private constructor(private readonly fulfillmentsValue: readonly RequirementFulfillment[]) {}

  static fromRequirements(requirements: readonly Requirement[]): RequirementFulfillmentSet {
    return new RequirementFulfillmentSet(
      requirements.map(requirement => requirement.fulfillment()),
    );
  }

  static fromSnapshots(snapshots: readonly RequirementSnapshot[]): RequirementFulfillmentSet {
    return new RequirementFulfillmentSet(
      snapshots.map(snapshot => RequirementFulfillment.fromSnapshot(snapshot)),
    );
  }

  hasOpenBlockingRequirement(): boolean {
    return this.openBlockingCount() > 0;
  }

  openBlockingCount(): number {
    return this.openBlockingRequirements().length;
  }

  openBlockingSummaries(): readonly string[] {
    return this.openBlockingRequirements().map(requirement => requirement.summary());
  }

  private openBlockingRequirements(): readonly RequirementFulfillment[] {
    return this.fulfillmentsValue.filter(requirement => requirement.isOpenBlocking());
  }
}

export class Requirement {
  private satisfiedValue: boolean;

  private constructor(
    private readonly id: RequirementRef,
    private readonly kindValue: RequirementKind,
    private readonly summaryValue: string,
    private readonly blockingValue: boolean,
    satisfied: boolean,
  ) {
    this.satisfiedValue = satisfied;
  }

  static of(input: {
    readonly id: string;
    readonly kind: RequirementKind;
    readonly summary: string;
    readonly blocking?: boolean;
  }): Requirement {
    const summary = input.summary.trim();
    if (!summary) {
      throw new Error('Gate requirement summary is required.');
    }
    return new Requirement(
      RequirementRef.of(input.id),
      input.kind,
      summary,
      input.blocking ?? true,
      false,
    );
  }

  static fromSnapshot(snapshot: RequirementSnapshot): Requirement {
    return new Requirement(
      RequirementRef.fromSnapshot(snapshot.id),
      snapshot.kind,
      snapshot.summary,
      snapshot.blocking,
      snapshot.satisfied,
    );
  }

  ref(): RequirementRef {
    return this.id;
  }

  blocks(): boolean {
    return this.fulfillment().blocks();
  }

  isSatisfied(): boolean {
    return this.fulfillment().isSatisfied();
  }

  fulfillment(): RequirementFulfillment {
    return RequirementFulfillment.fromRequirement(this);
  }

  satisfy(): void {
    this.satisfiedValue = true;
  }

  kind(): RequirementKind {
    return this.kindValue;
  }

  snapshot(): RequirementSnapshot {
    return {
      id: this.id.snapshot(),
      kind: this.kindValue,
      summary: this.summaryValue,
      blocking: this.blockingValue,
      satisfied: this.satisfiedValue,
    };
  }
}
