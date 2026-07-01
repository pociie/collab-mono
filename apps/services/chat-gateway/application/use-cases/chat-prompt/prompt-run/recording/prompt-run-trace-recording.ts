import type {
  RunTraceEventDraft,
  RunTraceEvent,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  RunGatewayPublisher,
} from '../../../../ports/outbound/run/run-gateway-publisher.js';
import type {
  RunSessionPersistence,
} from '../../../../ports/outbound/run/run-session-persistence.js';
import type {
  RunStore,
} from '../../../../ports/outbound/run/run-store.js';

export interface PromptRunTraceRecordingContext {
  readonly store: RunStore;
  readonly publisher: RunGatewayPublisher;
  readonly persistence: RunSessionPersistence;
  readonly traceId: () => string;
  readonly now: () => number;
}

export class PromptRunTraceRecording {
  private constructor(private readonly context: PromptRunTraceRecordingContext) {}

  static from(context: PromptRunTraceRecordingContext): PromptRunTraceRecording {
    return new PromptRunTraceRecording(context);
  }

  record(
    client: ChatRunClientPort,
    event: RunTraceEventDraft,
  ): RunTraceEvent {
    const trace: RunTraceEvent = {
      ...event,
      id: this.context.traceId(),
      ts: this.context.now(),
    };
    this.context.store.appendTrace(trace);
    this.context.publisher.runTraceRecorded(client, trace);
    this.context.persistence.appendTrace(trace);
    return trace;
  }
}
