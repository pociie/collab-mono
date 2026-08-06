import type { CloseRuntimeRouteSession } from '../../../application/ports/inbound/chat-runtime-use-case-ports.js';
import type { RuntimeRouteSession } from '@collab/feature-agent-runtime/inbound';
import type {
  PromptRunCancellationSessionHandle,
  PromptRunCancellationSessionRegistration,
  PromptRunCancellationSessionRegistry,
} from '../../../application/ports/outbound/run/prompt-run-cancellation-session-registry.js';
import type { PromptRunShadowModeAttemptCancellation } from '../../../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';

interface ActivePromptRunCancellationSession {
  readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
  readonly abortController: AbortController;
  readonly attemptCancellation?: PromptRunShadowModeAttemptCancellation;
  state: 'active' | 'settling' | 'settled';
}

export class InMemoryPromptRunCancellationSessionRegistry implements PromptRunCancellationSessionRegistry {
  private readonly records = new Map<string, ActivePromptRunCancellationSession>();

  constructor(private readonly closeRuntimeRouteSession: CloseRuntimeRouteSession) {}

  register(input: {
    readonly orchestratorRunId: string;
    readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
    readonly attemptCancellation?: PromptRunShadowModeAttemptCancellation;
  }): PromptRunCancellationSessionRegistration {
    if (this.records.has(input.orchestratorRunId)) {
      throw new Error(`Prompt run ${input.orchestratorRunId} already has an active execution.`);
    }
    const abortController = new AbortController();
    this.records.set(input.orchestratorRunId, {
      runtimeRouteSession: input.runtimeRouteSession,
      abortController,
      attemptCancellation: input.attemptCancellation,
      state: 'active',
    });
    return Object.freeze({ cancellationSignal: abortController.signal });
  }

  settle(input: {
    readonly orchestratorRunId: string;
    readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
  }): void {
    const record = this.claim(input.orchestratorRunId, input.runtimeRouteSession);
    if (record) this.settleClaimed(record, 'release');
  }

  cancel(orchestratorRunId: string): void {
    const record = this.claim(orchestratorRunId);
    if (record) this.settleClaimed(record, 'cancel');
  }

  /** Composition-private validation aid; this adapter is not a package export. */
  activeRecordCount(): number {
    return this.records.size;
  }

  private claim(
    orchestratorRunId: string,
    runtimeRouteSession?: PromptRunCancellationSessionHandle,
  ): ActivePromptRunCancellationSession | undefined {
    const record = this.records.get(orchestratorRunId);
    if (
      !record ||
      record.state !== 'active' ||
      (runtimeRouteSession && record.runtimeRouteSession !== runtimeRouteSession)
    )
      return undefined;

    record.state = 'settling';
    this.records.delete(orchestratorRunId);
    return record;
  }

  private settleClaimed(
    record: ActivePromptRunCancellationSession,
    attemptDisposition: 'release' | 'cancel',
  ): void {
    try {
      try {
        record.abortController.abort();
      } finally {
        this.closeRuntimeRouteSession.close(record.runtimeRouteSession as RuntimeRouteSession);
      }
    } finally {
      try {
        record.state = 'settled';
      } finally {
        this.disposeAttemptCancellation(record.attemptCancellation, attemptDisposition);
      }
    }
  }

  private disposeAttemptCancellation(
    attemptCancellation: PromptRunShadowModeAttemptCancellation | undefined,
    disposition: 'release' | 'cancel',
  ): void {
    try {
      if (disposition === 'release') attemptCancellation?.releaseAttempt();
      else attemptCancellation?.cancelAttempt();
    } catch {
      // The private capability must not alter the established Runtime close contract.
    }
  }
}
