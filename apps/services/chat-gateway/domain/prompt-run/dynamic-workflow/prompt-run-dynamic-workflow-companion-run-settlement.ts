import type {
  PromptRunDynamicWorkflowAssignedRunTrace,
  PromptRunDynamicWorkflowCompanionContractSnapshot,
  PromptRunDynamicWorkflowCompanionManifestSnapshot,
  PromptRunDynamicWorkflowCompanionOutputPatch,
  PromptRunDynamicWorkflowCompanionRunDraft,
  PromptRunDynamicWorkflowHandoffPackage,
  PromptRunDynamicWorkflowRunTrace,
} from './prompt-run-dynamic-workflow-companion-types.js';

export class PromptRunDynamicWorkflowCompanionRunSettlement<
  THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage = PromptRunDynamicWorkflowHandoffPackage,
> {
  private constructor(
    private readonly input: {
      readonly contract: PromptRunDynamicWorkflowCompanionContractSnapshot<THandoffPackage>;
      readonly companionRunId: string;
      readonly manifestId: string;
      readonly completedAt: number;
    },
  ) {}

  static from<THandoffPackage extends PromptRunDynamicWorkflowHandoffPackage>(input: {
    readonly contract: PromptRunDynamicWorkflowCompanionContractSnapshot<THandoffPackage>;
    readonly companionRunId: string;
    readonly manifestId?: string;
    readonly completedAt: number;
  }): PromptRunDynamicWorkflowCompanionRunSettlement<THandoffPackage> {
    return new PromptRunDynamicWorkflowCompanionRunSettlement({
      contract: input.contract,
      companionRunId: input.companionRunId,
      manifestId: input.manifestId ?? `manifest-${input.companionRunId}`,
      completedAt: input.completedAt,
    });
  }

  runDraft(): PromptRunDynamicWorkflowCompanionRunDraft {
    return {
      label: this.input.contract.label,
      purpose: this.input.contract.purpose,
      instruction: this.input.contract.instruction,
      contextRefs: this.input.contract.contextRefs,
    };
  }

  manifestSnapshot(): PromptRunDynamicWorkflowCompanionManifestSnapshot<THandoffPackage> {
    return {
      ...this.input.contract.manifest,
      id: this.input.manifestId,
      runId: this.input.companionRunId,
    };
  }

  traces(): readonly [
    PromptRunDynamicWorkflowAssignedRunTrace,
    PromptRunDynamicWorkflowAssignedRunTrace,
    PromptRunDynamicWorkflowAssignedRunTrace,
  ] {
    return [
      this.handoffTrace(),
      this.contextAssemblyTrace(),
      this.outputTrace(),
    ];
  }

  handoffTrace(): PromptRunDynamicWorkflowAssignedRunTrace {
    return this.traceFor(this.input.contract.handoffTrace);
  }

  contextAssemblyTrace(): PromptRunDynamicWorkflowAssignedRunTrace {
    return this.traceFor(this.input.contract.contextAssemblyTrace);
  }

  outputTrace(): PromptRunDynamicWorkflowAssignedRunTrace {
    return this.traceFor(this.input.contract.outputTrace);
  }

  outputPatch(): PromptRunDynamicWorkflowCompanionOutputPatch<THandoffPackage> {
    return {
      ...this.input.contract.outputPatch,
      completedAt: this.input.completedAt,
      manifestSnapshotId: this.input.manifestId,
    };
  }

  private traceFor(trace: PromptRunDynamicWorkflowRunTrace): PromptRunDynamicWorkflowAssignedRunTrace {
    return {
      ...trace,
      runId: this.input.companionRunId,
    };
  }
}
