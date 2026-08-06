import type { ChatPromptClientPort } from '../../../../ports/client/chat-client-port.js';
import type {
  CloseRuntimeRouteSession,
  RuntimeRouteSession,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { RuntimeStreamEventPublisher } from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { PromptRunCancellationSessionRegistry } from '../../../../ports/outbound/run/prompt-run-cancellation-session-registry.js';
import type { PromptRunShadowModeAttemptCancellation } from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type { ModelClientFactory } from '../../../../ports/outbound/runtime/runtime-model-client.js';
import type {
  WorkflowAIChatInput,
  WorkflowAIStreamEvent,
} from '../../../../ports/outbound/runtime/runtime-read-model.js';
import type {
  OrchestratorRun,
  PromptRunRequestRef,
  PromptRunTaskRef,
  PromptRunTraceIntent,
} from '../../../../../domain/prompt-run/index.js';
import { PromptRunStreamState } from '../../../../../domain/prompt-run/index.js';
import {
  nextRuntimeTextEventOrAbort,
  requestRuntimeTextIteratorReturn,
} from '../../runtime-text/unified-runtime-text-stream.js';
import { PreparedPromptRunCommunicationModel } from './prompt-run-communication-model-preparation.js';
import type {
  PromptRunCommunicationModelPreparation,
  PromptRunCommunicationSelectedModelMaterial,
} from './prompt-run-communication-model-preparation.js';

const STABLE_FAILURE_MESSAGE = 'Communication model execution failed.';

export type PromptRunCommunicationDirectExecutionUnavailableReason =
  | 'registration_failed'
  | 'selection_unavailable'
  | 'client_unavailable'
  | 'stream_unavailable'
  | 'execution_failed';

export type PromptRunCommunicationDirectExecutionResult =
  | Readonly<{ readonly status: 'completed' }>
  | Readonly<{ readonly status: 'cancelled' }>
  | Readonly<{
      readonly status: 'unavailable';
      readonly reason: PromptRunCommunicationDirectExecutionUnavailableReason;
    }>;

export interface PromptRunCommunicationDirectExecutionRuns {
  isCancelled(orchestratorRun: OrchestratorRun): boolean;
  appendOrchestratorReasoning(
    client: ChatPromptClientPort,
    orchestratorRun: OrchestratorRun,
    message: string,
  ): OrchestratorRun;
  emitRunTrace(client: ChatPromptClientPort, trace: PromptRunTraceIntent): unknown;
}

export interface PromptRunCommunicationDirectExecutionStartedResponse {
  publish(input: {
    readonly client: ChatPromptClientPort;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
  }): void;
}

export interface PromptRunCommunicationDirectExecutionFailureResponse {
  publish(input: {
    readonly client: ChatPromptClientPort;
    readonly error: Error;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly orchestratorRun: OrchestratorRun;
  }): unknown;
}

export interface PromptRunCommunicationDirectExecutionFinalResponse {
  complete(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly reply: string;
    readonly commit: (publish: () => void) => boolean;
  }): unknown;
}

export interface PromptRunCommunicationDirectExecutionCollaborators {
  readonly modelPreparation: PromptRunCommunicationModelPreparation;
  readonly modelClientFactory: ModelClientFactory;
  readonly cancellationSessions: PromptRunCancellationSessionRegistry;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
  readonly runs: PromptRunCommunicationDirectExecutionRuns;
  readonly streamPublisher: RuntimeStreamEventPublisher;
  readonly startedResponse: PromptRunCommunicationDirectExecutionStartedResponse;
  readonly failureResponse: PromptRunCommunicationDirectExecutionFailureResponse;
  readonly finalResponse: PromptRunCommunicationDirectExecutionFinalResponse;
}

export interface PromptRunCommunicationDirectExecutionInput {
  readonly client: ChatPromptClientPort;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly preparedModel: PreparedPromptRunCommunicationModel;
  readonly attemptCancellation?: PromptRunShadowModeAttemptCancellation;
}

export class PromptRunCommunicationDirectExecution {
  private constructor(
    private readonly collaborators: PromptRunCommunicationDirectExecutionCollaborators,
  ) {}

  static compose(
    collaborators: PromptRunCommunicationDirectExecutionCollaborators,
  ): PromptRunCommunicationDirectExecution {
    return new PromptRunCommunicationDirectExecution(collaborators);
  }

  async execute(
    input: PromptRunCommunicationDirectExecutionInput,
  ): Promise<PromptRunCommunicationDirectExecutionResult> {
    const acceptedInput = executionInputFrom(input);
    if (!acceptedInput) return unavailable('registration_failed');
    return this.executeAccepted(acceptedInput);
  }

  private async executeAccepted(
    input: PromptRunCommunicationDirectExecutionInput,
  ): Promise<PromptRunCommunicationDirectExecutionResult> {
    let acceptedOwnedMaterial = false;
    try {
      acceptedOwnedMaterial =
        Object.isFrozen(input.runtimeRouteSession) &&
        Object.isFrozen(input.preparedModel) &&
        input.preparedModel instanceof PreparedPromptRunCommunicationModel;
    } catch {
      acceptedOwnedMaterial = false;
    }
    if (!acceptedOwnedMaterial) {
      cancelAttempt(input.attemptCancellation);
      closeUnownedSession(this.collaborators.closeRuntimeRouteSession, input.runtimeRouteSession);
      this.publishStableFailure(input, input.orchestratorRun);
      return unavailable('registration_failed');
    }
    let registered = false;
    let cancelled = false;
    let activeRun = input.orchestratorRun;
    let cancellationSignal: AbortSignal;
    let activeIterator: AsyncIterator<WorkflowAIStreamEvent> | undefined;

    try {
      const registration = this.collaborators.cancellationSessions.register({
        orchestratorRunId: input.orchestratorRun.id,
        runtimeRouteSession: input.runtimeRouteSession,
        attemptCancellation: input.attemptCancellation,
      });
      if (!isObject(registration) || hasThen(registration)) {
        throw new Error(STABLE_FAILURE_MESSAGE);
      }
      const signalMaterial = dataPropertyFrom(registration, 'cancellationSignal', true);
      if (signalMaterial.status !== 'data' || !isObject(signalMaterial.value)) {
        throw new Error(STABLE_FAILURE_MESSAGE);
      }
      cancellationSignal = signalMaterial.value as AbortSignal;
      registered = true;
    } catch {
      cancelAttempt(input.attemptCancellation);
      closeUnownedSession(this.collaborators.closeRuntimeRouteSession, input.runtimeRouteSession);
      this.publishStableFailure(input, activeRun);
      return unavailable('registration_failed');
    }

    try {
      if (this.isCancelled(input, cancellationSignal)) {
        cancelled = true;
        return cancelledResult();
      }

      const selected = this.claimSelection(input);
      if (!selected) {
        this.publishStableFailure(input, activeRun);
        return unavailable('selection_unavailable');
      }
      if (this.isCancelled(input, cancellationSignal)) {
        cancelled = true;
        return cancelledResult();
      }

      const resolution = this.collaborators.modelClientFactory.create({
        providers: selected.providers,
        auth: selected.auth,
        preferredProviderId: selected.preferredProviderId,
        preferredModel: selected.preferredModel,
        preferredReasoningEffort: selected.preferredReasoningEffort,
        runtimeRouteSession: selected.runtimeRouteSession,
      });
      if (!isObject(resolution) || hasThen(resolution)) {
        this.publishStableFailure(input, activeRun);
        return unavailable('client_unavailable');
      }
      const clientMaterial = dataPropertyFrom(resolution, 'client', true);
      const modelClient = clientMaterial.status === 'data' ? clientMaterial.value : undefined;
      if (!isObject(modelClient) || hasThen(modelClient)) {
        this.publishStableFailure(input, activeRun);
        return unavailable('client_unavailable');
      }
      const streamTextMaterial = dataPropertyFrom(modelClient, 'streamText', false);
      if (streamTextMaterial.status !== 'data' || typeof streamTextMaterial.value !== 'function') {
        this.publishStableFailure(input, activeRun);
        return unavailable('client_unavailable');
      }
      const streamText = streamTextMaterial.value;
      if (this.isCancelled(input, cancellationSignal)) {
        cancelled = true;
        return cancelledResult();
      }

      this.collaborators.startedResponse.publish({
        client: input.client,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
      this.collaborators.runs.emitRunTrace(
        input.client,
        PromptRunStreamState.forRun(activeRun.id).modelStartedTrace('Communication model started'),
      );
      if (this.isCancelled(input, cancellationSignal)) {
        cancelled = true;
        return cancelledResult();
      }

      const chatInput = communicationChatInput(selected, cancellationSignal);
      let charged = false;
      const charge = <T>(conduct: () => T): T => {
        if (charged) throw new Error(STABLE_FAILURE_MESSAGE);
        charged = true;
        return conduct();
      };
      const events = charge(() => Reflect.apply(streamText, modelClient, [chatInput]));
      const iterator = guardedIteratorFrom(events);
      if (!iterator) {
        this.publishStableFailure(input, activeRun);
        return unavailable('stream_unavailable');
      }
      activeIterator = iterator;

      let reply = '';
      while (true) {
        if (this.isCancelled(input, cancellationSignal)) {
          requestRuntimeTextIteratorReturn(iterator);
          cancelled = true;
          return cancelledResult();
        }
        const next = await nextRuntimeTextEventOrAbort(iterator, cancellationSignal);
        if (!next) {
          cancelled = true;
          return cancelledResult();
        }
        if (next.done) break;
        if (this.isCancelled(input, cancellationSignal)) {
          requestRuntimeTextIteratorReturn(iterator);
          cancelled = true;
          return cancelledResult();
        }

        const event = safeCommunicationStreamEvent(next.value);
        if (!event) throw new Error(STABLE_FAILURE_MESSAGE);
        const step = PromptRunStreamState.forRun(activeRun.id).workflowAIStreamStep(event);
        if (step.reasoningText) {
          activeRun = this.collaborators.runs.appendOrchestratorReasoning(
            input.client,
            activeRun,
            step.reasoningText,
          );
          if (this.isCancelled(input, cancellationSignal)) {
            requestRuntimeTextIteratorReturn(iterator);
            cancelled = true;
            return cancelledResult();
          }
        }
        if (step.trace) {
          this.collaborators.runs.emitRunTrace(input.client, step.trace);
          if (this.isCancelled(input, cancellationSignal)) {
            requestRuntimeTextIteratorReturn(iterator);
            cancelled = true;
            return cancelledResult();
          }
        }
        if (step.clientStreamEvent) {
          this.collaborators.streamPublisher.streamEvent(
            input.client,
            step.clientStreamEvent as WorkflowAIStreamEvent,
            { requestRef: input.requestRef, taskRef: input.taskRef },
          );
        }
        if (step.replyDelta) reply += step.replyDelta;
        if (step.completedReply !== undefined) reply = step.completedReply;
      }

      if (this.isCancelled(input, cancellationSignal)) {
        cancelled = true;
        return cancelledResult();
      }
      let completionCommitted = false;
      let completionCommitOpen = true;
      try {
        const completionOperation = this.collaborators.finalResponse.complete({
          orchestratorRun: activeRun,
          requestRef: input.requestRef,
          taskRef: input.taskRef,
          reply,
          commit: publish => {
            if (
              !completionCommitOpen ||
              completionCommitted ||
              cancelled ||
              this.isCancelled(input, cancellationSignal)
            ) {
              return false;
            }
            completionCommitOpen = false;
            completionCommitted = true;
            publish();
            return true;
          },
        });
        observeNativePromiseRejection(completionOperation);
      } catch {
        completionCommitOpen = false;
        if (completionCommitted) return completedResult();
        throw new Error(STABLE_FAILURE_MESSAGE);
      }
      completionCommitOpen = false;
      if (!completionCommitted) {
        if (this.isCancelled(input, cancellationSignal)) {
          cancelled = true;
          return cancelledResult();
        }
        throw new Error(STABLE_FAILURE_MESSAGE);
      }
      return completedResult();
    } catch {
      if (activeIterator) requestRuntimeTextIteratorReturn(activeIterator);
      if (this.safeCancellationState(input, cancellationSignal)) {
        cancelled = true;
        return cancelledResult();
      }
      this.publishStableFailure(input, activeRun);
      return unavailable('execution_failed');
    } finally {
      if (cancelled) {
        try {
          this.collaborators.cancellationSessions.cancel(input.orchestratorRun.id);
        } catch {
          // The terminal result remains cancelled even if an adapter rejects duplicate cleanup.
        }
      }
      if (registered) {
        try {
          this.collaborators.cancellationSessions.settle({
            orchestratorRunId: input.orchestratorRun.id,
            runtimeRouteSession: input.runtimeRouteSession,
          });
        } catch {
          // Registration transferred cleanup ownership; never close the session directly here.
        }
      }
    }
  }

  private claimSelection(
    input: PromptRunCommunicationDirectExecutionInput,
  ): PromptRunCommunicationSelectedModelMaterial | undefined {
    let selected: PromptRunCommunicationSelectedModelMaterial | undefined;
    let acceptedCount = 0;
    const claimed =
      this.collaborators.modelPreparation.claimSelectedModelMaterialForRuntimeRouteSession(
        input.preparedModel.selectionReceipt,
        input.runtimeRouteSession,
        material => {
          acceptedCount += 1;
          selected = material;
        },
      );
    return claimed === true && acceptedCount === 1 ? selected : undefined;
  }

  private isCancelled(
    input: PromptRunCommunicationDirectExecutionInput,
    signal: AbortSignal,
  ): boolean {
    return signal.aborted || this.collaborators.runs.isCancelled(input.orchestratorRun);
  }

  private safeCancellationState(
    input: PromptRunCommunicationDirectExecutionInput,
    signal: AbortSignal,
  ): boolean {
    try {
      return signal.aborted || this.collaborators.runs.isCancelled(input.orchestratorRun);
    } catch {
      return false;
    }
  }

  private publishStableFailure(
    input: PromptRunCommunicationDirectExecutionInput,
    orchestratorRun: OrchestratorRun,
  ): void {
    try {
      const failureOperation = this.collaborators.failureResponse.publish({
        client: input.client,
        error: new Error(STABLE_FAILURE_MESSAGE),
        requestRef: input.requestRef,
        taskRef: input.taskRef,
        orchestratorRun,
      });
      observeNativePromiseRejection(failureOperation);
    } catch {
      // Failure reporting is best effort and must never reveal the rejected adapter error.
    }
  }
}

const EXECUTION_INPUT_REQUIRED_KEYS = [
  'client',
  'requestRef',
  'orchestratorRun',
  'runtimeRouteSession',
  'preparedModel',
] as const;
const EXECUTION_INPUT_OPTIONAL_KEYS = ['taskRef', 'attemptCancellation'] as const;

function executionInputFrom(
  value: unknown,
): PromptRunCommunicationDirectExecutionInput | undefined {
  try {
    if (!isObject(value)) return undefined;
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return undefined;
    if (Object.getOwnPropertySymbols(value).length > 0) return undefined;
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const allowed = new Set<string>([
      ...EXECUTION_INPUT_REQUIRED_KEYS,
      ...EXECUTION_INPUT_OPTIONAL_KEYS,
    ]);
    if (Object.keys(descriptors).some(key => !allowed.has(key))) return undefined;
    for (const key of EXECUTION_INPUT_REQUIRED_KEYS) {
      const descriptor = descriptors[key];
      if (!descriptor || !('value' in descriptor) || !descriptor.enumerable) return undefined;
    }
    for (const key of EXECUTION_INPUT_OPTIONAL_KEYS) {
      const descriptor = descriptors[key];
      if (descriptor && (!('value' in descriptor) || !descriptor.enumerable)) return undefined;
    }
    return Object.freeze({
      client: descriptors.client?.value as ChatPromptClientPort,
      requestRef: descriptors.requestRef?.value as PromptRunRequestRef,
      ...(descriptors.taskRef
        ? { taskRef: descriptors.taskRef.value as PromptRunTaskRef | undefined }
        : {}),
      orchestratorRun: descriptors.orchestratorRun?.value as OrchestratorRun,
      runtimeRouteSession: descriptors.runtimeRouteSession?.value as RuntimeRouteSession,
      preparedModel: descriptors.preparedModel?.value as PreparedPromptRunCommunicationModel,
      ...(descriptors.attemptCancellation
        ? {
            attemptCancellation: descriptors.attemptCancellation.value as
              | PromptRunShadowModeAttemptCancellation
              | undefined,
          }
        : {}),
    });
  } catch {
    return undefined;
  }
}

function communicationChatInput(
  selected: PromptRunCommunicationSelectedModelMaterial,
  cancellationSignal: AbortSignal,
): WorkflowAIChatInput {
  const messages = Object.freeze(
    selected.transcript.messages.map(message =>
      Object.freeze({ role: message.role, content: message.content }),
    ),
  );
  return Object.freeze({
    ...(selected.transcript.system === undefined ? {} : { system: selected.transcript.system }),
    messages,
    model: selected.preferredModel,
    reasoningEffort: selected.preferredReasoningEffort,
    cancellationSignal,
  }) as unknown as WorkflowAIChatInput;
}

function guardedIteratorFrom(
  value: AsyncIterable<WorkflowAIStreamEvent> | undefined,
): AsyncIterator<WorkflowAIStreamEvent> | undefined {
  try {
    if (!isObject(value) || hasThen(value)) return undefined;
    const iteratorFactory = dataPropertyFrom(value, Symbol.asyncIterator, false);
    if (iteratorFactory.status !== 'data' || typeof iteratorFactory.value !== 'function') {
      return undefined;
    }
    const source = Reflect.apply(iteratorFactory.value, value, []) as unknown;
    if (!isObject(source) || hasThen(source)) return undefined;
    const next = dataPropertyFrom(source, 'next', false);
    if (next.status !== 'data' || typeof next.value !== 'function') return undefined;
    const returned = dataPropertyFrom(source, 'return', false);
    if (returned.status === 'invalid') return undefined;
    if (returned.status === 'data' && typeof returned.value !== 'function') return undefined;
    return Object.freeze({
      next(): Promise<IteratorResult<WorkflowAIStreamEvent>> {
        const operation = Reflect.apply(
          next.value as (...args: never[]) => unknown,
          source,
          [],
        ) as unknown;
        if (!isNativePromise(operation)) throw new Error(STABLE_FAILURE_MESSAGE);
        return operation as Promise<IteratorResult<WorkflowAIStreamEvent>>;
      },
      ...(returned.status === 'data'
        ? {
            return(): Promise<IteratorResult<WorkflowAIStreamEvent>> {
              const operation = Reflect.apply(
                returned.value as (...args: never[]) => unknown,
                source,
                [],
              ) as unknown;
              if (!isNativePromise(operation)) throw new Error(STABLE_FAILURE_MESSAGE);
              return operation as Promise<IteratorResult<WorkflowAIStreamEvent>>;
            },
          }
        : {}),
    });
  } catch {
    return undefined;
  }
}

function safeCommunicationStreamEvent(value: unknown): WorkflowAIStreamEvent | undefined {
  try {
    if (!isObject(value) || Object.getPrototypeOf(value) !== Object.prototype) return undefined;
    const descriptors = Object.getOwnPropertyDescriptors(value);
    if (Object.getOwnPropertySymbols(value).length > 0) return undefined;
    const type = descriptors.type;
    if (!type || !('value' in type) || !type.enumerable || typeof type.value !== 'string') {
      return undefined;
    }
    if (type.value === 'started') {
      return Object.keys(descriptors).length === 1
        ? ({ type: 'started' } as WorkflowAIStreamEvent)
        : undefined;
    }
    if (
      type.value !== 'reasoning_summary_delta' &&
      type.value !== 'text_delta' &&
      type.value !== 'completed'
    ) {
      return undefined;
    }
    const text = descriptors.text;
    if (
      Object.keys(descriptors).length !== 2 ||
      !text ||
      !('value' in text) ||
      !text.enumerable ||
      typeof text.value !== 'string'
    ) {
      return undefined;
    }
    return Object.freeze({ type: type.value, text: text.value }) as WorkflowAIStreamEvent;
  } catch {
    return undefined;
  }
}

function hasThen(value: object): boolean {
  return dataPropertyFrom(value, 'then', false).status !== 'absent';
}

type DataPropertySnapshot =
  | Readonly<{ readonly status: 'absent' }>
  | Readonly<{ readonly status: 'invalid' }>
  | Readonly<{ readonly status: 'data'; readonly value: unknown }>;

function dataPropertyFrom(value: object, key: PropertyKey, ownOnly: boolean): DataPropertySnapshot {
  let cursor: object | null = value;
  while (cursor) {
    const descriptor = Object.getOwnPropertyDescriptor(cursor, key);
    if (descriptor) {
      return 'value' in descriptor
        ? { status: 'data', value: descriptor.value }
        : { status: 'invalid' };
    }
    if (ownOnly) break;
    cursor = Object.getPrototypeOf(cursor) as object | null;
  }
  return { status: 'absent' };
}

function isNativePromise(value: unknown): value is Promise<unknown> {
  return isObject(value) && Object.getPrototypeOf(value) === Promise.prototype;
}

function observeNativePromiseRejection(value: unknown): void {
  if (!isObject(value)) return;
  try {
    void Promise.prototype.then.call(value, undefined, () => undefined);
  } catch {
    // A malformed asynchronous collaborator result cannot change the terminal outcome.
  }
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

function cancelAttempt(attempt: PromptRunShadowModeAttemptCancellation | undefined): void {
  if (!attempt) return;
  try {
    attempt.cancelAttempt();
  } catch {
    // The session is still unowned and must be closed even if attempt cleanup fails.
  }
}

function closeUnownedSession(
  closer: CloseRuntimeRouteSession,
  runtimeRouteSession: RuntimeRouteSession,
): void {
  try {
    closer.close(runtimeRouteSession);
  } catch {
    // Registration failed, so no other local owner can perform this best-effort cleanup.
  }
}

function completedResult(): PromptRunCommunicationDirectExecutionResult {
  return Object.freeze({ status: 'completed' });
}

function cancelledResult(): PromptRunCommunicationDirectExecutionResult {
  return Object.freeze({ status: 'cancelled' });
}

function unavailable(
  reason: PromptRunCommunicationDirectExecutionUnavailableReason,
): PromptRunCommunicationDirectExecutionResult {
  return Object.freeze({ status: 'unavailable', reason });
}
