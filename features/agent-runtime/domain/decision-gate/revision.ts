export interface RevisionRefSnapshot {
  readonly id: string;
}

export class RevisionRef {
  private constructor(private readonly value: string) {}

  static of(id: string): RevisionRef {
    const normalized = id.trim();
    if (!normalized) {
      throw new Error('Gate revision reference id is required.');
    }
    return new RevisionRef(normalized);
  }

  static fromSnapshot(snapshot: RevisionRefSnapshot): RevisionRef {
    return RevisionRef.of(snapshot.id);
  }

  toString(): string {
    return this.value;
  }

  snapshot(): RevisionRefSnapshot {
    return { id: this.value };
  }
}

export interface RevisionSnapshot {
  readonly id: RevisionRefSnapshot;
  readonly summary: string;
  readonly evidenceRef: string;
}

export interface RevisionEvidenceSnapshot {
  readonly evidenceRef: string;
  readonly hasEvidenceRef: boolean;
}

export class RevisionEvidence {
  private constructor(private readonly value: RevisionEvidenceSnapshot) {}

  static fromRevision(revision: Revision): RevisionEvidence {
    return RevisionEvidence.fromSnapshot(revision.snapshot());
  }

  static fromSnapshot(snapshot: RevisionSnapshot): RevisionEvidence {
    return new RevisionEvidence({
      evidenceRef: snapshot.evidenceRef,
      hasEvidenceRef: Boolean(snapshot.evidenceRef),
    });
  }

  hasEvidenceRef(): boolean {
    return this.value.hasEvidenceRef;
  }

  evidenceRef(): string {
    return this.value.evidenceRef;
  }

  snapshot(): RevisionEvidenceSnapshot {
    return { ...this.value };
  }
}

export class Revision {
  private constructor(
    private readonly id: RevisionRef,
    private readonly summaryValue: string,
    private readonly evidenceRefValue: string,
  ) {}

  static of(input: {
    readonly id: string;
    readonly summary: string;
    readonly evidenceRef: string;
  }): Revision {
    const summary = input.summary.trim();
    const evidenceRef = input.evidenceRef.trim();
    if (!summary) {
      throw new Error('Gate revision summary is required.');
    }
    if (!evidenceRef) {
      throw new Error('Gate revision evidence reference is required.');
    }
    return new Revision(RevisionRef.of(input.id), summary, evidenceRef);
  }

  static fromSnapshot(snapshot: RevisionSnapshot): Revision {
    return new Revision(
      RevisionRef.fromSnapshot(snapshot.id),
      snapshot.summary,
      snapshot.evidenceRef,
    );
  }

  ref(): RevisionRef {
    return this.id;
  }

  hasEvidenceRef(): boolean {
    return this.evidence().hasEvidenceRef();
  }

  evidence(): RevisionEvidence {
    return RevisionEvidence.fromRevision(this);
  }

  snapshot(): RevisionSnapshot {
    return {
      id: this.id.snapshot(),
      summary: this.summaryValue,
      evidenceRef: this.evidenceRefValue,
    };
  }
}
