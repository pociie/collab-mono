import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunDynamicWorkflowCompanionRunSettlement,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunDynamicWorkflowCompanionContractSnapshot,
} from '../../../../domain/prompt-run/index.js';
import {
  createDynamicWorkflowCompanionMaterializationRecordingContext,
  type DynamicWorkflowCompanionMaterializationRecordingContext,
  type DynamicWorkflowCompanionMaterializationRecordingContextInput,
} from './dynamic-workflow-companion-materialization-recording-collaborators.js';

export type {
  DynamicWorkflowCompanionMaterializationRecordingContext,
  DynamicWorkflowCompanionMaterializationRecordingContextInput,
} from './dynamic-workflow-companion-materialization-recording-collaborators.js';

export class DynamicWorkflowCompanionMaterializationRecording {
  private constructor(private readonly context: DynamicWorkflowCompanionMaterializationRecordingContext) {}

  static from(
    input: DynamicWorkflowCompanionMaterializationRecordingContextInput,
  ): DynamicWorkflowCompanionMaterializationRecording {
    return new DynamicWorkflowCompanionMaterializationRecording(
      createDynamicWorkflowCompanionMaterializationRecordingContext(input),
    );
  }

  record(input: {
    readonly companionRun: SubAgentRun;
    readonly contract: PromptRunDynamicWorkflowCompanionContractSnapshot;
  }): SubAgentRun {
    const settlement = PromptRunDynamicWorkflowCompanionRunSettlement.from({
      contract: input.contract,
      companionRunId: input.companionRun.id,
      completedAt: this.context.now(),
    });
    const [handoffTrace, contextAssemblyTrace, outputTrace] = settlement.traces();
    this.context.runs.emitRunTrace(this.context.client, handoffTrace);
    this.context.runs.recordManifestSnapshot(
      this.context.client,
      settlement.manifestSnapshot() as RuntimeManifestSnapshot,
    );
    this.context.runs.emitRunTrace(this.context.client, contextAssemblyTrace);
    const materializedRun = this.context.runs.updateSubAgentRun(
      this.context.client,
      input.companionRun,
      settlement.outputPatch(),
    );
    this.context.runs.emitRunTrace(this.context.client, outputTrace);
    return materializedRun;
  }
}
