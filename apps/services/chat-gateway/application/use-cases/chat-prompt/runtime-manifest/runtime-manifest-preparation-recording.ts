import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  ContextSufficiencyVerdict,
  EvaluateContextSufficiency,
  EvaluateContextSufficiencyInput,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PreExecutionInterruptionSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunHandoffReloadLoadedCommand,
  PromptRunRuntimePreparationReviewRequest,
  PromptRunTraceIntent,
  RuntimePreparationInterruptionState,
} from '../../../../domain/prompt-run/index.js';

import type {
  HandoffReloadRequestStore,
} from '../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  ManifestRecordingCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';

type RuntimePreparationReviewManifest = {
  readonly id: string;
  readonly loadedContext?: EvaluateContextSufficiencyInput['loadedContext'];
};

interface RuntimePreparationSettlement {
  manifestSnapshot(): RuntimePreparationReviewManifest;
  handoffReloadLoadedCommand(input?: {
    readonly workspacePath?: string;
  }): PromptRunHandoffReloadLoadedCommand | undefined;
  traces(): readonly PromptRunTraceIntent[];
  interruptionState(): RuntimePreparationInterruptionState;
  manifestPatch(): { readonly manifestSnapshotId: string };
  preExecutionBlock(): PreExecutionInterruptionSnapshot | undefined;
  contextSufficiencyReviewRequest(input: {
    readonly userRequest?: string;
    readonly fallbackUserRequest: string;
    readonly intent?: EvaluateContextSufficiencyInput['intent'];
    readonly inspection: EvaluateContextSufficiencyInput['inspection'];
  }): PromptRunRuntimePreparationReviewRequest<
    NonNullable<RuntimePreparationReviewManifest['loadedContext']>[number],
    EvaluateContextSufficiencyInput['inspection'],
    EvaluateContextSufficiencyInput['intent']
  > | undefined;
  contextSufficiencyTrace(
    verdict: ContextSufficiencyVerdict,
  ): PromptRunTraceIntent | undefined;
}

export class RuntimeManifestPreparationRecording {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runs: ManifestRecordingCollaboration;
    readonly handoffReloadRequests?: HandoffReloadRequestStore;
    readonly evaluateSufficiency?: EvaluateContextSufficiency;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: ManifestRecordingCollaboration;
    readonly handoffReloadRequests?: HandoffReloadRequestStore;
    readonly evaluateSufficiency?: EvaluateContextSufficiency;
  }): RuntimeManifestPreparationRecording {
    return new RuntimeManifestPreparationRecording(input);
  }

  record(input: {
    readonly subAgentRun: SubAgentRun;
    readonly settlement: RuntimePreparationSettlement;
    readonly workspacePath?: string;
    readonly userRequest?: string;
    readonly intent?: EvaluateContextSufficiencyInput['intent'];
    readonly inspection: EvaluateContextSufficiencyInput['inspection'];
  }): {
    readonly preExecutionBlock?: PreExecutionInterruptionSnapshot;
    readonly interruptedBeforeContextSufficiencyReview: boolean;
  } {
    this.context.runs.recordManifestSnapshot(
      this.context.client,
      input.settlement.manifestSnapshot() as RuntimeManifestSnapshot,
    );
    this.rememberLoadedHandoffReload(input.settlement.handoffReloadLoadedCommand({
      workspacePath: input.workspacePath,
    }));
    for (const trace of input.settlement.traces()) {
      this.context.runs.emitRunTrace(this.context.client, trace);
    }
    this.context.runs.updateSubAgentRun(
      this.context.client,
      input.subAgentRun,
      input.settlement.manifestPatch(),
    );
    const interruptionState = input.settlement.interruptionState();
    if (interruptionState.allowsContextSufficiencyReview()) {
      this.requestContextSufficiencyReview(input);
    }
    return {
      preExecutionBlock: input.settlement.preExecutionBlock(),
      interruptedBeforeContextSufficiencyReview: interruptionState.interruptedBeforeContextSufficiencyReview(),
    };
  }

  private rememberLoadedHandoffReload(command: PromptRunHandoffReloadLoadedCommand | undefined): void {
    if (!command) return;
    void this.context.handoffReloadRequests?.markLoaded(command).catch(() => {});
  }

  private requestContextSufficiencyReview(input: {
    readonly subAgentRun: SubAgentRun;
    readonly settlement: RuntimePreparationSettlement;
    readonly userRequest?: string;
    readonly intent?: EvaluateContextSufficiencyInput['intent'];
    readonly inspection: EvaluateContextSufficiencyInput['inspection'];
  }): void {
    const review = input.settlement.contextSufficiencyReviewRequest({
      userRequest: input.userRequest,
      fallbackUserRequest: input.subAgentRun.instruction,
      intent: input.intent,
      inspection: input.inspection,
    });
    if (!this.context.evaluateSufficiency || !review) return;
    void this.context.evaluateSufficiency
      .conduct(review)
      .then(verdict => {
        const trace = input.settlement.contextSufficiencyTrace(verdict);
        if (trace) this.context.runs.emitRunTrace(this.context.client, trace);
      })
      .catch(() => {});
  }
}
