export interface PromptRunRuntimeDriverRequirementInput {
  readonly handoffPackage?: unknown;
  readonly manifest: {
    readonly mcps?: readonly unknown[];
  };
}

export class PromptRunRuntimeDriverRequirements {
  private constructor(private readonly input: PromptRunRuntimeDriverRequirementInput) {}

  static from(input: PromptRunRuntimeDriverRequirementInput): PromptRunRuntimeDriverRequirements {
    return new PromptRunRuntimeDriverRequirements(input);
  }

  snapshot(): {
    readonly requiresNativeHandoff: boolean;
    readonly requiresNativeMcp: boolean;
  } {
    return {
      requiresNativeHandoff: Boolean(this.input.handoffPackage),
      requiresNativeMcp: (this.input.manifest.mcps?.length ?? 0) > 0,
    };
  }
}
