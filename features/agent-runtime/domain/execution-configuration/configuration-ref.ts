export interface ConfigurationRefSnapshot {
  readonly id: string;
}

export class ConfigurationRef {
  private constructor(private readonly value: string) {}

  static of(id: string): ConfigurationRef {
    const normalized = id.trim();
    if (!normalized) {
      throw new Error('Configuration reference id is required.');
    }
    return new ConfigurationRef(normalized);
  }

  static fromSnapshot(snapshot: ConfigurationRefSnapshot): ConfigurationRef {
    return ConfigurationRef.of(snapshot.id);
  }

  toString(): string {
    return this.value;
  }

  snapshot(): ConfigurationRefSnapshot {
    return { id: this.value };
  }
}
