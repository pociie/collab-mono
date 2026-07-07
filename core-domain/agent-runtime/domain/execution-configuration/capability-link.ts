export interface CapabilityLinkSnapshot {
  readonly manifestRef: string;
  readonly coverageSummary?: string;
}

export class CapabilityLink {
  private constructor(private readonly props: CapabilityLinkSnapshot) {}

  static to(input: CapabilityLinkSnapshot): CapabilityLink {
    const manifestRef = input.manifestRef.trim();
    if (!manifestRef) {
      throw new Error('Capability manifest reference is required.');
    }
    return new CapabilityLink({
      manifestRef,
      coverageSummary: input.coverageSummary,
    });
  }

  static fromSnapshot(snapshot: CapabilityLinkSnapshot): CapabilityLink {
    return CapabilityLink.to(snapshot);
  }

  snapshot(): CapabilityLinkSnapshot {
    return { ...this.props };
  }
}
