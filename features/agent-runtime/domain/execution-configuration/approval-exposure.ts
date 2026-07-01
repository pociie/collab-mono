export interface ApprovalExposureSnapshot {
  readonly required: boolean;
  readonly reason?: string;
}

export class ApprovalExposure {
  private constructor(private readonly value: ApprovalExposureSnapshot) {}

  static required(reason: string): ApprovalExposure {
    const normalized = reason.trim();
    if (!normalized) {
      throw new Error('Approval exposure reason is required.');
    }
    return new ApprovalExposure({
      required: true,
      reason: normalized,
    });
  }

  static none(): ApprovalExposure {
    return new ApprovalExposure({
      required: false,
    });
  }

  required(): boolean {
    return this.value.required;
  }

  reason(): string | undefined {
    return this.value.reason;
  }

  snapshot(): ApprovalExposureSnapshot {
    return { ...this.value };
  }
}
