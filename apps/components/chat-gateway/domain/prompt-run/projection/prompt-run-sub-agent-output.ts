export interface PromptRunSubAgentOutputCandidate {
  readonly output?: {
    readonly data?: unknown;
  };
}

export class PromptRunSubAgentOutput {
  private constructor(private readonly run: PromptRunSubAgentOutputCandidate) {}

  static from(run: PromptRunSubAgentOutputCandidate): PromptRunSubAgentOutput {
    return new PromptRunSubAgentOutput(run);
  }

  handoffPackageId(): string | undefined {
    const data = this.run.output?.data;
    if (!data || typeof data !== 'object' || !('handoffPackage' in data)) {
      return undefined;
    }

    const handoffPackage = data.handoffPackage;
    if (!handoffPackage || typeof handoffPackage !== 'object' || !('id' in handoffPackage)) {
      return undefined;
    }

    const id = (handoffPackage as { id?: unknown }).id;
    return typeof id === 'string' ? id : undefined;
  }

  isConsensusOutputSource(): boolean {
    const data = this.run.output?.data;
    return !Boolean(data && typeof data === 'object' && 'scaffoldOnly' in data && data.scaffoldOnly === true);
  }
}

export function handoffPackageIdFromRun(run: PromptRunSubAgentOutputCandidate): string | undefined {
  return PromptRunSubAgentOutput.from(run).handoffPackageId();
}

export function isConsensusOutputSource(run: PromptRunSubAgentOutputCandidate): boolean {
  return PromptRunSubAgentOutput.from(run).isConsensusOutputSource();
}
