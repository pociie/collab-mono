import type {
  SessionContinuationState,
} from '../../../../ports/outbound/runtime/index.js';
import {
  PromptRunOrchestrationTracePlan,
  type PromptRunContextAssemblyTracesInput,
} from '../../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  RunTraceCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';
import type {
  PromptRouteContext,
  RoutedPromptRequest,
} from '../../prompt-route/index.js';

type ContextAssemblyTraceInput = PromptRunContextAssemblyTracesInput['contextEvidence'];
type RuntimeArtifactTraceInput = PromptRunContextAssemblyTracesInput['artifactOverride'];

export interface PromptRunOrchestratorContextTraceRecordingInput {
  readonly client: ChatRunClientPort;
  readonly orchestratorRun: OrchestratorRun;
  readonly routedPrompt: RoutedPromptRequest;
  readonly routeContext: PromptRouteContext;
  readonly continuationState?: SessionContinuationState;
  readonly contextAssembly: {
    contextEvidenceTraceInput(): ContextAssemblyTraceInput;
  };
  readonly runtimeArtifact: {
    artifactOverrideTraceInput(): RuntimeArtifactTraceInput;
  };
  readonly compactedKinds: readonly string[];
}

export class PromptRunOrchestratorContextTraceRecording {
  private constructor(private readonly context: {
    readonly runs: RunTraceCollaboration;
  }) {}

  static from(input: {
    readonly runs: RunTraceCollaboration;
  }): PromptRunOrchestratorContextTraceRecording {
    return new PromptRunOrchestratorContextTraceRecording({
      runs: input.runs,
    });
  }

  record(input: PromptRunOrchestratorContextTraceRecordingInput): void {
    for (const trace of PromptRunOrchestrationTracePlan.contextAssemblyTraces({
      runId: input.orchestratorRun.id,
      runKind: 'orchestrator',
      continuation: input.continuationState ? {
        signal: input.routedPrompt.continuationSignal(),
        state: input.continuationState,
        routeContractId: input.routeContext.id(),
      } : undefined,
      contextEvidence: input.contextAssembly.contextEvidenceTraceInput(),
      structuredRouteDecision: input.routedPrompt.structuredRouteDecision(),
      artifactOverride: input.runtimeArtifact.artifactOverrideTraceInput(),
      compactedKinds: input.compactedKinds,
    })) {
      this.context.runs.emitRunTrace(input.client, trace);
    }
  }

  publish(input: PromptRunOrchestratorContextTraceRecordingInput): void {
    this.record(input);
  }
}
