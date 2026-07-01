export class CollaborationRef {
  private constructor(private readonly value: string) {
    if (!value.trim()) {
      throw new Error('Collaboration ref cannot be empty.');
    }
  }

  static of(value: string): CollaborationRef {
    return new CollaborationRef(value);
  }

  equals(other: CollaborationRef): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

