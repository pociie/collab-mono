import type { CloseRuntimeRouteSession } from '../../../application/ports/inbound/chat-runtime-use-case-ports.js';
import type { RuntimeRouteSession } from '@collab/feature-agent-runtime/inbound';
import type {
  PromptRunCancellationSessionHandle,
  PromptRunCancellationSessionRegistration,
  PromptRunCancellationSessionRegistry,
} from '../../../application/ports/outbound/run/prompt-run-cancellation-session-registry.js';

interface ActivePromptRunCancellationSession {
  readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
  readonly abortController: AbortController;
  state: 'active' | 'settling' | 'settled';
}

export class InMemoryPromptRunCancellationSessionRegistry implements PromptRunCancellationSessionRegistry {
  private readonly records = new Map<string, ActivePromptRunCancellationSession>();

  constructor(private readonly closeRuntimeRouteSession: CloseRuntimeRouteSession) {}

  register(input: {
    readonly orchestratorRunId: string;
    readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
  }): PromptRunCancellationSessionRegistration {
    if (this.records.has(input.orchestratorRunId)) {
      throw new Error(`Prompt run ${input.orchestratorRunId} already has an active execution.`);
    }
    const abortController = new AbortController();
    this.records.set(input.orchestratorRunId, {
      runtimeRouteSession: input.runtimeRouteSession,
      abortController,
      state: 'active',
    });
    return Object.freeze({ cancellationSignal: abortController.signal });
  }

  settle(input: {
    readonly orchestratorRunId: string;
    readonly runtimeRouteSession: PromptRunCancellationSessionHandle;
  }): void {
    const record = this.claim(input.orchestratorRunId, input.runtimeRouteSession);
    if (record) this.settleClaimed(record);
  }

  cancel(orchestratorRunId: string): void {
    const record = this.claim(orchestratorRunId);
    if (record) this.settleClaimed(record);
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

  private settleClaimed(record: ActivePromptRunCancellationSession): void {
    try {
      record.abortController.abort();
    } finally {
      try {
        this.closeRuntimeRouteSession.close(record.runtimeRouteSession as RuntimeRouteSession);
      } finally {
        record.state = 'settled';
      }
    }
  }
}
