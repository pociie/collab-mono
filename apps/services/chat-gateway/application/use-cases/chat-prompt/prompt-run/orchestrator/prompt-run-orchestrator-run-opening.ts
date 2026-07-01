import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  SessionContinuationState,
} from '../../../../ports/outbound/runtime/index.js';
import type {
  PromptRunContextRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  SessionPersistence,
} from '../../../../ports/outbound/session/session-persistence.js';
import type {
  RunOpeningCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';
import type {
  PromptRouteContext,
  RoutedPromptRequest,
} from '../../prompt-route/index.js';
import {
  type PromptRunOrchestratorContextTraceRecordingInput,
  PromptRunOrchestratorContextTraceRecording,
} from './prompt-run-orchestrator-context-trace-recording.js';

export interface PromptRunOrchestratorRunOpeningSnapshot {
  readonly orchestratorRun: OrchestratorRun;
}

export interface PromptRunOrchestratorRunOpeningInput {
  readonly client: ChatRunClientPort;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly content: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly persist?: SessionPersistence;
  readonly routedPrompt: RoutedPromptRequest;
  readonly routeContext: PromptRouteContext;
  readonly continuationState?: SessionContinuationState;
  readonly contextAssembly: PromptRunOrchestratorContextTraceRecordingInput['contextAssembly'];
  readonly runtimeArtifact: PromptRunOrchestratorContextTraceRecordingInput['runtimeArtifact'];
  readonly compactedKinds: readonly string[];
}

export class PromptRunOrchestratorRunOpening {
  private constructor(private readonly input: {
    readonly runs: RunOpeningCollaboration;
  }) {}

  static from(input: {
    readonly runs: RunOpeningCollaboration;
  }): PromptRunOrchestratorRunOpening {
    return new PromptRunOrchestratorRunOpening(input);
  }

  open(input: PromptRunOrchestratorRunOpeningInput): PromptRunOrchestratorRunOpeningSnapshot {
    const orchestratorRun = this.input.runs.createOrchestratorRun(input.client, {
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      content: input.content,
      contextRefs: input.contextRefs,
    }, input.persist);
    PromptRunOrchestratorContextTraceRecording.from({
      runs: this.input.runs,
    }).record({
      client: input.client,
      orchestratorRun,
      routedPrompt: input.routedPrompt,
      routeContext: input.routeContext,
      continuationState: input.continuationState,
      contextAssembly: input.contextAssembly,
      runtimeArtifact: input.runtimeArtifact,
      compactedKinds: input.compactedKinds,
    });
    return { orchestratorRun };
  }
}
