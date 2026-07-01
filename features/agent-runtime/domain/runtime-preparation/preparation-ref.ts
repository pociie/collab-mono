export interface RuntimePreparationRefSnapshot {
  readonly id: string;
}

export class RuntimePreparationRef {
  private constructor(private readonly value: string) {}

  static of(id: string): RuntimePreparationRef {
    const normalized = id.trim();
    if (!normalized) {
      throw new Error('Runtime preparation reference id is required.');
    }
    return new RuntimePreparationRef(normalized);
  }

  static fromSnapshot(snapshot: RuntimePreparationRefSnapshot): RuntimePreparationRef {
    return RuntimePreparationRef.of(snapshot.id);
  }

  equals(other: RuntimePreparationRef): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }

  snapshot(): RuntimePreparationRefSnapshot {
    return { id: this.value };
  }
}

export interface RuntimePreparationRefSource {
  ref(): RuntimePreparationRef;
}
