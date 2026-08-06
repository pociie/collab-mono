import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunShadowModeAttemptCancellation } from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type { WorkflowAIStreamEvent } from '../../../../ports/outbound/runtime/runtime-read-model.js';
import type {
  OrchestratorRun,
  PromptRunRequestRef,
} from '../../../../../domain/prompt-run/index.js';
import { PreparedPromptRunCommunicationModel } from './prompt-run-communication-model-preparation.js';
import type {
  PromptRunCommunicationModelPreparation,
  PromptRunCommunicationSelectedModelMaterial,
} from './prompt-run-communication-model-preparation.js';
import {
  PromptRunCommunicationDirectExecution,
  type PromptRunCommunicationDirectExecutionCollaborators,
  type PromptRunCommunicationDirectExecutionInput,
} from './prompt-run-communication-direct-execution.js';

const REQUEST_REF: PromptRunRequestRef = Object.freeze({
  id: 'request-1',
  label: 'Communication request',
  excerpt: 'hello',
});
const ORCHESTRATOR: OrchestratorRun = Object.freeze({
  id: 'orchestrator-1',
  requestRefId: REQUEST_REF.id,
  userInstruction: 'hello',
  status: 'running',
  contextRefs: Object.freeze([]),
  subAgentRunIds: Object.freeze([]),
  createdAt: 1,
});
const SESSION = Object.freeze({}) as RuntimeRouteSession;
const RECEIPT = Object.freeze({});
const PREPARED = PreparedPromptRunCommunicationModel.create(
  Object.freeze({}) as never,
  RECEIPT as never,
);

describe('PromptRunCommunicationDirectExecution', () => {
  it('fail-contains a hostile outer input before any collaborator observes it', async () => {
    const harness = createHarness();
    const hostileInput = new Proxy(
      {},
      {
        ownKeys() {
          throw new Error('private-input-proxy');
        },
      },
    ) as PromptRunCommunicationDirectExecutionInput;

    const result = await harness.execution.execute(hostileInput);

    expect(result).toEqual({ status: 'unavailable', reason: 'registration_failed' });
    expect(Object.isFrozen(result)).toBe(true);
    expect(harness.cancellation.register).not.toHaveBeenCalled();
    expect(harness.failure.publish).not.toHaveBeenCalled();
  });

  it('registers, claims, and conducts exactly one frozen direct stream before completing', async () => {
    const order: string[] = [];
    const streamText = vi.fn((_input: unknown) => {
      order.push('streamText');
      return stream(
        { type: 'started' },
        { type: 'reasoning_summary_delta', text: 'think' },
        { type: 'text_delta', text: 'hel' },
        { type: 'text_delta', text: 'lo' },
        { type: 'completed', text: 'hello' },
      );
    });
    const harness = createHarness({ order, streamText });

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'completed',
    });

    expect(order).toEqual([
      'register',
      'claim',
      'factory',
      'started',
      'trace',
      'streamText',
      'reasoning',
      'trace',
      'stream',
      'stream',
      'stream',
      'final',
      'settle',
    ]);
    expect(streamText).toHaveBeenCalledOnce();
    expect(harness.cancellation.register).toHaveBeenCalledWith({
      orchestratorRunId: ORCHESTRATOR.id,
      runtimeRouteSession: SESSION,
      attemptCancellation: undefined,
    });
    const modelInput = streamText.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(modelInput).toMatchObject({
      system: 'system',
      model: 'codex-mini-latest',
      reasoningEffort: 'low',
      messages: [
        { role: 'user', content: 'hello' },
        { role: 'assistant', content: 'prior' },
      ],
    });
    expect(modelInput).not.toHaveProperty('toolPolicy');
    expect(modelInput).not.toHaveProperty('runtimeSandbox');
    expect(modelInput).not.toHaveProperty('attachments');
    expect(Object.isFrozen(modelInput)).toBe(true);
    expect(Object.isFrozen(modelInput.messages)).toBe(true);
    expect(harness.factory.create).toHaveBeenCalledWith({
      providers: harness.selected.providers,
      auth: harness.selected.auth,
      preferredProviderId: 'configured-openai',
      preferredModel: 'codex-mini-latest',
      preferredReasoningEffort: 'low',
      runtimeRouteSession: SESSION,
    });
    expect(harness.runs.appendOrchestratorReasoning).toHaveBeenCalledWith(
      harness.input.client,
      ORCHESTRATOR,
      'think',
    );
    expect(harness.final.complete).toHaveBeenCalledWith({
      orchestratorRun: ORCHESTRATOR,
      requestRef: REQUEST_REF,
      taskRef: undefined,
      reply: 'hello',
      commit: expect.any(Function),
    });
    expect(harness.cancellation.cancel).not.toHaveBeenCalled();
    expect(harness.close.close).not.toHaveBeenCalled();
  });

  it('cancels after the started boundary without charging or publishing terminal output', async () => {
    const streamText = vi.fn(() => stream({ type: 'completed', text: 'late' }));
    const harness = createHarness({ streamText });
    harness.runs.isCancelled.mockReturnValueOnce(false).mockReturnValueOnce(true);

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'cancelled',
    });

    expect(streamText).not.toHaveBeenCalled();
    expect(harness.cancellation.cancel).toHaveBeenCalledOnce();
    expect(harness.cancellation.settle).toHaveBeenCalledOnce();
    expect(harness.failure.publish).not.toHaveBeenCalled();
    expect(harness.final.complete).not.toHaveBeenCalled();
    expect(harness.close.close).not.toHaveBeenCalled();
  });

  it('cancels a charged stream during iteration without failure or completion', async () => {
    const streamText = vi.fn(() =>
      stream(
        { type: 'text_delta', text: 'partial' },
        { type: 'completed', text: 'must-not-complete' },
      ),
    );
    const harness = createHarness({ streamText });
    harness.publisher.streamEvent.mockImplementationOnce(() => harness.controller.abort());

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'cancelled',
    });

    expect(streamText).toHaveBeenCalledOnce();
    expect(harness.publisher.streamEvent).toHaveBeenCalledOnce();
    expect(harness.cancellation.cancel).toHaveBeenCalledOnce();
    expect(harness.cancellation.settle).toHaveBeenCalledOnce();
    expect(harness.failure.publish).not.toHaveBeenCalled();
    expect(harness.final.complete).not.toHaveBeenCalled();
  });

  it('rechecks cancellation after the claim before factory and started publication', async () => {
    const holder: { harness?: Harness } = {};
    const harness = createHarness({
      claim: consume => {
        const current = holder.harness;
        if (!current) throw new Error('missing harness');
        consume(current.selected);
        current.controller.abort();
        return true;
      },
    });
    holder.harness = harness;

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'cancelled',
    });

    expect(harness.factory.create).not.toHaveBeenCalled();
    expect(harness.cancellation.cancel).toHaveBeenCalledOnce();
    expect(harness.failure.publish).not.toHaveBeenCalled();
    expect(harness.final.complete).not.toHaveBeenCalled();
  });

  it('rejects an unfrozen session before registration and closes its unowned input', async () => {
    const harness = createHarness();
    const unfrozenSession = {} as RuntimeRouteSession;
    harness.input = { ...harness.input, runtimeRouteSession: unfrozenSession };

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'unavailable',
      reason: 'registration_failed',
    });

    expect(harness.cancellation.register).not.toHaveBeenCalled();
    expect(harness.close.close).toHaveBeenCalledExactlyOnceWith(unfrozenSession);
    expect(stableFailureMessage(harness)).toBe('Communication model execution failed.');
  });

  it('contains hostile nested ownership and cancellation signal proxies', async () => {
    const sessionProxy = new Proxy(
      {},
      {
        isExtensible() {
          throw new Error('private-session-proxy');
        },
      },
    ) as RuntimeRouteSession;
    const sessionHarness = createHarness();
    sessionHarness.input = { ...sessionHarness.input, runtimeRouteSession: sessionProxy };
    await expect(sessionHarness.execution.execute(sessionHarness.input)).resolves.toEqual({
      status: 'unavailable',
      reason: 'registration_failed',
    });

    const signalHarness = createHarness();
    signalHarness.cancellation.register.mockReturnValue({
      cancellationSignal: new Proxy(signalHarness.controller.signal, {
        get() {
          throw new Error('private-signal-proxy');
        },
      }),
    });
    await expect(signalHarness.execution.execute(signalHarness.input)).resolves.toEqual({
      status: 'unavailable',
      reason: 'execution_failed',
    });
    expect(JSON.stringify(signalHarness.failure.publish.mock.calls)).not.toContain(
      'private-signal-proxy',
    );
  });

  it('lets cancellation win when final publication has not claimed the terminal commit', async () => {
    const harness = createHarness();
    harness.final.complete.mockImplementation(input => {
      harness.controller.abort();
      return input.commit(() => {
        throw new Error('must not publish');
      });
    });

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'cancelled',
    });

    expect(harness.cancellation.cancel).toHaveBeenCalledOnce();
    expect(harness.failure.publish).not.toHaveBeenCalled();
  });

  it('keeps completion as the single winner after the terminal commit linearizes', async () => {
    const harness = createHarness();
    harness.final.complete.mockImplementation(input =>
      input.commit(() => {
        harness.controller.abort();
      }),
    );

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'completed',
    });

    expect(harness.cancellation.cancel).not.toHaveBeenCalled();
    expect(harness.cancellation.settle).toHaveBeenCalledOnce();
    expect(harness.failure.publish).not.toHaveBeenCalled();
  });

  it('does not publish a competing failure when completion throws after its commit', async () => {
    const harness = createHarness();
    harness.final.complete.mockImplementation(input => {
      input.commit(() => undefined);
      throw new Error('private-post-commit-error');
    });

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'completed',
    });

    expect(harness.failure.publish).not.toHaveBeenCalled();
    expect(harness.cancellation.cancel).not.toHaveBeenCalled();
    expect(harness.cancellation.settle).toHaveBeenCalledOnce();
  });

  it('burns an unclaimed terminal commit when the final collaborator returns', async () => {
    const harness = createHarness();
    const latePublish = vi.fn();
    let retainedCommit: ((publish: () => void) => boolean) | undefined;
    harness.final.complete.mockImplementation(input => {
      retainedCommit = input.commit;
      return undefined;
    });

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'unavailable',
      reason: 'execution_failed',
    });

    expect(retainedCommit?.(latePublish)).toBe(false);
    expect(latePublish).not.toHaveBeenCalled();
    expect(harness.failure.publish).toHaveBeenCalledOnce();
    expect(harness.cancellation.settle).toHaveBeenCalledOnce();
  });

  it('observes a rejected asynchronous final result after the terminal commit', async () => {
    const harness = createHarness();
    harness.final.complete.mockImplementation(input => {
      input.commit(() => undefined);
      return Promise.reject(new Error('private-final-async-secret'));
    });

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'completed',
    });
    await Promise.resolve();

    expect(harness.failure.publish).not.toHaveBeenCalled();
    expect(harness.cancellation.settle).toHaveBeenCalledOnce();
  });

  it('observes a rejected asynchronous stable-failure publication', async () => {
    const harness = createHarness();
    harness.factory.create.mockImplementation(() => {
      throw new Error('private-factory-secret');
    });
    harness.failure.publish.mockReturnValue(
      Promise.reject(new Error('private-failure-async-secret')),
    );

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'unavailable',
      reason: 'execution_failed',
    });
    await Promise.resolve();

    expect(stableFailureMessage(harness)).toBe('Communication model execution failed.');
    expect(harness.cancellation.settle).toHaveBeenCalledOnce();
  });

  it('cancels an untransferred attempt and closes only when registration fails', async () => {
    const attempt = {
      cancelAttempt: vi.fn(),
      releaseAttempt: vi.fn(),
    } as unknown as PromptRunShadowModeAttemptCancellation;
    const harness = createHarness();
    harness.cancellation.register.mockImplementation(() => {
      throw new Error('private registration secret');
    });
    harness.input = { ...harness.input, attemptCancellation: attempt };

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'unavailable',
      reason: 'registration_failed',
    });

    expect(attempt.cancelAttempt).toHaveBeenCalledOnce();
    expect(attempt.releaseAttempt).not.toHaveBeenCalled();
    expect(harness.close.close).toHaveBeenCalledExactlyOnceWith(SESSION);
    expect(harness.cancellation.settle).not.toHaveBeenCalled();
    expect(stableFailureMessage(harness)).toBe('Communication model execution failed.');
  });

  it('consumes the selection receipt once and never retries or falls back', async () => {
    let available = true;
    const streamText = vi.fn(() => stream({ type: 'completed', text: 'done' }));
    const harness = createHarness({
      streamText,
      claim: consume => {
        if (!available) return false;
        available = false;
        consume(harness.selected);
        return true;
      },
    });

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'completed',
    });
    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'unavailable',
      reason: 'selection_unavailable',
    });

    expect(streamText).toHaveBeenCalledOnce();
    expect(harness.factory.create).toHaveBeenCalledOnce();
    expect(harness.cancellation.register).toHaveBeenCalledTimes(2);
    expect(harness.cancellation.settle).toHaveBeenCalledTimes(2);
  });

  it.each([
    {
      name: 'secret-bearing factory throw',
      configure(harness: Harness) {
        harness.factory.create.mockImplementation(() => {
          throw new Error('sk-private-factory-secret');
        });
      },
    },
    {
      name: 'hostile thenable stream',
      configure(harness: Harness) {
        harness.streamText.mockReturnValue({
          then: () => undefined,
          [Symbol.asyncIterator]: () => ({ next: async () => ({ done: true, value: undefined }) }),
        } as never);
      },
    },
    {
      name: 'hostile thenable client',
      configure(harness: Harness) {
        harness.factory.create.mockReturnValue({
          client: {
            then: () => undefined,
            generateStructured: vi.fn(),
            generateText: vi.fn(),
            streamText: harness.streamText,
          },
        });
      },
    },
    {
      name: 'hostile stream accessor client',
      configure(harness: Harness) {
        const client = {
          generateStructured: vi.fn(),
          generateText: vi.fn(),
        } as Record<string, unknown>;
        Object.defineProperty(client, 'streamText', {
          enumerable: true,
          get() {
            throw new Error('sk-private-stream-accessor');
          },
        });
        harness.factory.create.mockReturnValue({ client });
      },
    },
    {
      name: 'non-native iterator next',
      configure(harness: Harness) {
        harness.streamText.mockReturnValue({
          [Symbol.asyncIterator]: () => ({
            next: () => ({ then: () => undefined }),
          }),
        } as never);
      },
    },
    {
      name: 'stream publisher failure',
      configure(harness: Harness) {
        harness.streamText.mockReturnValue(stream({ type: 'text_delta', text: 'private-output' }));
        harness.publisher.streamEvent.mockImplementation(() => {
          throw new Error('sk-private-publisher-secret');
        });
      },
    },
    {
      name: 'final completion failure',
      configure(harness: Harness) {
        harness.final.complete.mockImplementation(() => {
          throw new Error('sk-private-final-secret');
        });
      },
    },
  ])('fail-closes $name with one stable value-free failure', async ({ configure }) => {
    const harness = createHarness();
    configure(harness);

    const result = await harness.execution.execute(harness.input);

    expect(result.status).toBe('unavailable');
    expect(JSON.stringify(result)).not.toMatch(/private|secret|sk-/i);
    expect(stableFailureMessage(harness)).toBe('Communication model execution failed.');
    expect(harness.failure.publish).toHaveBeenCalledOnce();
    expect(harness.cancellation.settle).toHaveBeenCalledOnce();
    expect(harness.close.close).not.toHaveBeenCalled();
  });

  it('requests iterator return when a post-conduct collaborator fails', async () => {
    const returned = vi.fn(() => Promise.resolve({ done: true, value: undefined }));
    const events: AsyncIterable<WorkflowAIStreamEvent> = {
      [Symbol.asyncIterator]() {
        let emitted = false;
        return {
          next: () => {
            if (emitted) return Promise.resolve({ done: true, value: undefined });
            emitted = true;
            return Promise.resolve({
              done: false,
              value: { type: 'text_delta', text: 'partial' } as WorkflowAIStreamEvent,
            });
          },
          return: returned,
        };
      },
    };
    const harness = createHarness({ streamText: vi.fn(() => events) });
    harness.publisher.streamEvent.mockImplementation(() => {
      throw new Error('private-publisher-error');
    });

    await expect(harness.execution.execute(harness.input)).resolves.toEqual({
      status: 'unavailable',
      reason: 'execution_failed',
    });

    expect(returned).toHaveBeenCalledOnce();
    expect(stableFailureMessage(harness)).toBe('Communication model execution failed.');
  });

  it('remains dormant and contains no alternate authority or execution edges', () => {
    const source = readFileSync(
      new URL('./prompt-run-communication-direct-execution.ts', import.meta.url),
      'utf8',
    );
    for (const forbidden of [
      'process.env',
      'COLLAB_PROMPT_RUN_COMMUNICATION_MODE',
      'sendInLane',
      'MODEL_CLIENT_FACTORY',
      'generateStructured(',
      'generateText(',
      'toolPolicy:',
      'runtimeSandbox:',
      'attachments:',
    ]) {
      expect(source).not.toContain(forbidden);
    }
  });
});

interface Harness {
  readonly execution: PromptRunCommunicationDirectExecution;
  input: PromptRunCommunicationDirectExecutionInput;
  readonly selected: PromptRunCommunicationSelectedModelMaterial;
  readonly streamText: ReturnType<typeof vi.fn>;
  readonly factory: { create: ReturnType<typeof vi.fn> };
  readonly cancellation: {
    register: ReturnType<typeof vi.fn>;
    settle: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };
  readonly close: { close: ReturnType<typeof vi.fn> };
  readonly runs: {
    isCancelled: ReturnType<typeof vi.fn>;
    appendOrchestratorReasoning: ReturnType<typeof vi.fn>;
    emitRunTrace: ReturnType<typeof vi.fn>;
  };
  readonly publisher: { streamEvent: ReturnType<typeof vi.fn> };
  readonly failure: { publish: ReturnType<typeof vi.fn> };
  readonly final: { complete: ReturnType<typeof vi.fn> };
  readonly controller: AbortController;
}

function createHarness(
  options: {
    readonly order?: string[];
    readonly streamText?: ReturnType<typeof vi.fn>;
    readonly claim?: (
      consume: (selected: PromptRunCommunicationSelectedModelMaterial) => unknown,
    ) => boolean;
  } = {},
): Harness {
  const order = options.order ?? [];
  const controller = new AbortController();
  const selected = selectedMaterial();
  const streamText = options.streamText ?? vi.fn(() => stream({ type: 'completed', text: 'done' }));
  const modelPreparation = {
    claimSelectedModelMaterialForRuntimeRouteSession: vi.fn(
      (
        receipt: unknown,
        session: unknown,
        consume: (material: PromptRunCommunicationSelectedModelMaterial) => unknown,
      ) => {
        order.push('claim');
        expect(receipt).toBe(RECEIPT);
        expect(session).toBe(SESSION);
        if (options.claim) return options.claim(consume);
        consume(selected);
        return true;
      },
    ),
  } as unknown as PromptRunCommunicationModelPreparation;
  const cancellation = {
    register: vi.fn(() => {
      order.push('register');
      return Object.freeze({ cancellationSignal: controller.signal });
    }),
    settle: vi.fn(() => order.push('settle')),
    cancel: vi.fn(() => order.push('cancel')),
  };
  const factory = {
    create: vi.fn(() => {
      order.push('factory');
      return { client: { generateStructured: vi.fn(), generateText: vi.fn(), streamText } };
    }),
  };
  const close = { close: vi.fn(() => order.push('close')) };
  const runs = {
    isCancelled: vi.fn(() => false),
    appendOrchestratorReasoning: vi.fn((_client, run) => {
      order.push('reasoning');
      return run;
    }),
    emitRunTrace: vi.fn(() => order.push('trace')),
  };
  const publisher = { streamEvent: vi.fn(() => order.push('stream')) };
  const started = { publish: vi.fn(() => order.push('started')) };
  const failure = { publish: vi.fn(() => order.push('failure')) };
  const final = {
    complete: vi.fn((input: { readonly commit: (publish: () => void) => boolean }) =>
      input.commit(() => {
        order.push('final');
      }),
    ),
  };
  const collaborators = {
    modelPreparation,
    modelClientFactory: factory,
    cancellationSessions: cancellation,
    closeRuntimeRouteSession: close,
    runs,
    streamPublisher: publisher,
    startedResponse: started,
    failureResponse: failure,
    finalResponse: final,
  } as unknown as PromptRunCommunicationDirectExecutionCollaborators;
  return {
    execution: PromptRunCommunicationDirectExecution.compose(collaborators),
    input: {
      client: { emit: vi.fn() },
      requestRef: REQUEST_REF,
      orchestratorRun: ORCHESTRATOR,
      runtimeRouteSession: SESSION,
      preparedModel: PREPARED,
    },
    selected,
    streamText,
    factory,
    cancellation,
    close,
    runs,
    publisher,
    failure,
    final,
    controller,
  };
}

function selectedMaterial(): PromptRunCommunicationSelectedModelMaterial {
  return Object.freeze({
    providers: Object.freeze([
      Object.freeze({
        id: 'configured-openai',
        kind: 'openai',
        models: Object.freeze(['codex-mini-latest'] as const),
      }),
    ] as const),
    auth: Object.freeze([
      Object.freeze({
        providerId: 'configured-openai',
        connectionMethod: 'apiKey',
        authenticated: true,
        apiKey: 'sk-private-test-key',
      }),
    ] as const),
    preferredProviderId: 'configured-openai',
    preferredModel: 'codex-mini-latest',
    preferredReasoningEffort: 'low',
    transcript: Object.freeze({
      system: 'system',
      messages: Object.freeze([
        Object.freeze({ role: 'user' as const, content: 'hello' }),
        Object.freeze({ role: 'assistant' as const, content: 'prior' }),
      ]),
    }),
    runtimeRouteSession: SESSION,
  });
}

function stream(...events: WorkflowAIStreamEvent[]): AsyncIterable<WorkflowAIStreamEvent> {
  return (async function* () {
    for (const event of events) yield event;
  })();
}

function stableFailureMessage(harness: Harness): string | undefined {
  const publication = harness.failure.publish.mock.calls[0]?.[0] as
    | { readonly error?: Error }
    | undefined;
  return publication?.error?.message;
}
