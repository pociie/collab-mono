export interface GateRefSnapshot {
  readonly id: string;
}

export class GateRef {
  private constructor(private readonly value: string) {}

  static of(id: string): GateRef {
    const normalized = id.trim();
    if (!normalized) {
      throw new Error('Gate reference id is required.');
    }
    return new GateRef(normalized);
  }

  static fromSnapshot(snapshot: GateRefSnapshot): GateRef {
    return GateRef.of(snapshot.id);
  }

  equals(other: GateRef): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }

  snapshot(): GateRefSnapshot {
    return { id: this.value };
  }
}
