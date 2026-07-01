// 런타임(Codex / OpenAI Agents SDK / Claude Agent SDK / Strands)에 무관한 정규화 트레이스 이벤트
// 각 어댑터가 이 타입으로 번역 → AgentTraceRepository에 저장 → UI "Worked for" 패널에 표시

export type AgentTraceEvent =
  | { kind: 'reasoning_step'; agentId: string; summary: string; ts: number }
  | { kind: 'plan_update';    agentId: string; plan: string;    ts: number }
  | { kind: 'tool_call';      agentId: string; toolName: string; args?: unknown;
      status: 'pending' | 'success' | 'failed'; ts: number }
  | { kind: 'file_change';    path: string; changeType: 'created' | 'modified' | 'deleted'; ts: number }
  | { kind: 'web_search';     query: string; ts: number }
  | { kind: 'agent_message';  agentId: string; content: string; ts: number }
  | { kind: 'handoff';        fromAgentId: string; toAgentId: string; ts: number };

// 한 workflow run의 누적 트레이스 값 타입
export type AgentExecutionTrace = {
  readonly runId: string;
  readonly events: readonly AgentTraceEvent[];
  readonly isStreaming: boolean;
  readonly startedAt: number;
  readonly completedAt?: number;
};

export interface AgentTraceEventLogSnapshot {
  readonly runId: string;
  readonly events: readonly AgentTraceEvent[];
  readonly eventCount: number;
  readonly eventKinds: readonly AgentTraceEvent['kind'][];
  readonly agentIds: readonly string[];
  readonly toolCallCount: number;
  readonly handoffCount: number;
  readonly latestTimestamp?: number;
}

export class AgentTraceEventLog {
  private constructor(
    private readonly runIdValue: string,
    private readonly eventsValue: readonly AgentTraceEvent[],
  ) {}

  static from(input: {
    readonly runId: string;
    readonly events: readonly AgentTraceEvent[];
  }): AgentTraceEventLog {
    return new AgentTraceEventLog(
      input.runId,
      input.events.map(cloneAgentTraceEvent),
    );
  }

  eventCount(): number {
    return this.eventsValue.length;
  }

  hasEvents(): boolean {
    return this.eventsValue.length > 0;
  }

  events(): readonly AgentTraceEvent[] {
    return this.eventsValue.map(cloneAgentTraceEvent);
  }

  eventKinds(): readonly AgentTraceEvent['kind'][] {
    return this.eventsValue.map(event => event.kind);
  }

  agentIds(): readonly string[] {
    const ids: string[] = [];
    for (const event of this.eventsWithAgentRefs()) {
      for (const id of agentIdsFor(event)) {
        if (!ids.includes(id)) {
          ids.push(id);
        }
      }
    }
    return ids;
  }

  toolCallCount(): number {
    return this.toolCallEvents().length;
  }

  handoffCount(): number {
    return this.handoffEvents().length;
  }

  latestTimestamp(): number | undefined {
    return this.eventsValue.at(-1)?.ts;
  }

  snapshot(): AgentTraceEventLogSnapshot {
    return {
      runId: this.runIdValue,
      events: this.events(),
      eventCount: this.eventCount(),
      eventKinds: this.eventKinds(),
      agentIds: this.agentIds(),
      toolCallCount: this.toolCallCount(),
      handoffCount: this.handoffCount(),
      latestTimestamp: this.latestTimestamp(),
    };
  }

  private eventsWithAgentRefs(): readonly AgentTraceEvent[] {
    return this.eventsValue.filter(event => agentIdsFor(event).length > 0);
  }

  private toolCallEvents(): readonly AgentTraceEvent[] {
    return this.eventsValue.filter(event => event.kind === 'tool_call');
  }

  private handoffEvents(): readonly AgentTraceEvent[] {
    return this.eventsValue.filter(event => event.kind === 'handoff');
  }
}

export interface AgentTraceStreamingStateSnapshot {
  readonly runId: string;
  readonly isStreaming: boolean;
  readonly startedAt: number;
  readonly completedAt?: number;
}

export class AgentTraceStreamingState {
  private constructor(private readonly value: AgentTraceStreamingStateSnapshot) {}

  static from(input: AgentTraceStreamingStateSnapshot): AgentTraceStreamingState {
    return new AgentTraceStreamingState({ ...input });
  }

  isStreaming(): boolean {
    return this.value.isStreaming;
  }

  isComplete(): boolean {
    return !this.value.isStreaming;
  }

  snapshot(): AgentTraceStreamingStateSnapshot {
    return { ...this.value };
  }
}

export interface AgentTraceObservationSnapshot {
  readonly runId: string;
  readonly eventLog: AgentTraceEventLogSnapshot;
  readonly streaming: AgentTraceStreamingStateSnapshot;
}

export class AgentTraceTimestamp {
  private constructor(private readonly valueMs: number) {}

  static now(): AgentTraceTimestamp {
    return new AgentTraceTimestamp(Date.now());
  }

  static from(valueMs: number): AgentTraceTimestamp {
    return new AgentTraceTimestamp(valueMs);
  }

  value(): number {
    return this.valueMs;
  }
}

export class AgentTraceObservation {
  private constructor(
    private readonly eventLogValue: AgentTraceEventLog,
    private readonly streamingValue: AgentTraceStreamingState,
  ) {}

  static from(input: {
    readonly eventLog: AgentTraceEventLog;
    readonly streaming: AgentTraceStreamingState;
  }): AgentTraceObservation {
    return new AgentTraceObservation(input.eventLog, input.streaming);
  }

  runId(): string {
    return this.streamingValue.snapshot().runId;
  }

  hasEvents(): boolean {
    return this.eventLogValue.hasEvents();
  }

  eventCount(): number {
    return this.eventLogValue.eventCount();
  }

  isStreaming(): boolean {
    return this.streamingValue.isStreaming();
  }

  isComplete(): boolean {
    return this.streamingValue.isComplete();
  }

  eventLog(): AgentTraceEventLog {
    return AgentTraceEventLog.from(this.eventLogValue.snapshot());
  }

  streamingState(): AgentTraceStreamingState {
    return AgentTraceStreamingState.from(this.streamingValue.snapshot());
  }

  executionTrace(): AgentExecutionTrace {
    const eventLog = this.eventLogValue.snapshot();
    const streaming = this.streamingValue.snapshot();
    return {
      runId: streaming.runId,
      events: eventLog.events.map(cloneAgentTraceEvent),
      isStreaming: streaming.isStreaming,
      startedAt: streaming.startedAt,
      completedAt: streaming.completedAt,
    };
  }

  snapshot(): AgentTraceObservationSnapshot {
    return {
      runId: this.runId(),
      eventLog: this.eventLogValue.snapshot(),
      streaming: this.streamingValue.snapshot(),
    };
  }
}

export class AgentTrace {
  private readonly eventsValue: AgentTraceEvent[];
  private completedAtValue?: number;

  private constructor(
    private readonly runIdValue: string,
    events: readonly AgentTraceEvent[],
    private isStreamingValue: boolean,
    private readonly startedAtValue: number,
    completedAt?: number,
  ) {
    this.eventsValue = events.map(cloneAgentTraceEvent);
    this.completedAtValue = completedAt;
  }

  static start(input: {
    readonly runId: string;
    readonly startedAt?: number;
  }): AgentTrace {
    return new AgentTrace(
      input.runId,
      [],
      true,
      input.startedAt !== undefined
        ? AgentTraceTimestamp.from(input.startedAt).value()
        : AgentTraceTimestamp.now().value(),
    );
  }

  static rehydrate(snapshot: AgentExecutionTrace): AgentTrace {
    return new AgentTrace(
      snapshot.runId,
      snapshot.events,
      snapshot.isStreaming,
      snapshot.startedAt,
      snapshot.completedAt,
    );
  }

  recordEvent(event: AgentTraceEvent): void {
    this.eventsValue.push(cloneAgentTraceEvent(event));
  }

  complete(input: { readonly completedAt?: number } = {}): void {
    this.isStreamingValue = false;
    this.completedAtValue = input.completedAt !== undefined
      ? AgentTraceTimestamp.from(input.completedAt).value()
      : AgentTraceTimestamp.now().value();
  }

  eventLog(): AgentTraceEventLog {
    return AgentTraceEventLog.from({
      runId: this.runIdValue,
      events: this.eventsValue,
    });
  }

  eventsSnapshot(): readonly AgentTraceEvent[] {
    return this.eventLog().events();
  }

  streamingState(): AgentTraceStreamingState {
    return AgentTraceStreamingState.from({
      runId: this.runIdValue,
      isStreaming: this.isStreamingValue,
      startedAt: this.startedAtValue,
      completedAt: this.completedAtValue,
    });
  }

  observation(): AgentTraceObservation {
    return AgentTraceObservation.from({
      eventLog: this.eventLog(),
      streaming: this.streamingState(),
    });
  }

  snapshot(): AgentExecutionTrace {
    return this.observation().executionTrace();
  }
}

// 순수 빌더 함수 — 불변 값 반환
export const createTrace = (runId: string): AgentExecutionTrace =>
  AgentTrace.start({ runId }).snapshot();

export const appendTraceEvent = (
  trace: AgentExecutionTrace,
  event: AgentTraceEvent,
): AgentExecutionTrace => {
  const root = AgentTrace.rehydrate(trace);
  root.recordEvent(event);
  return root.snapshot();
};

export const completeTrace = (trace: AgentExecutionTrace): AgentExecutionTrace => {
  const root = AgentTrace.rehydrate(trace);
  root.complete();
  return root.snapshot();
};

export const cloneAgentExecutionTrace = (trace: AgentExecutionTrace): AgentExecutionTrace => ({
  runId: trace.runId,
  events: trace.events.map(cloneAgentTraceEvent),
  isStreaming: trace.isStreaming,
  startedAt: trace.startedAt,
  completedAt: trace.completedAt,
});

export const cloneAgentTraceEvent = (event: AgentTraceEvent): AgentTraceEvent => {
  if (event.kind === 'tool_call') {
    return {
      ...event,
      args: cloneTracePayload(event.args),
    };
  }
  return { ...event };
};

const agentIdsFor = (event: AgentTraceEvent): readonly string[] => {
  switch (event.kind) {
    case 'reasoning_step':
    case 'plan_update':
    case 'tool_call':
    case 'agent_message':
      return [event.agentId];
    case 'handoff':
      return [event.fromAgentId, event.toAgentId];
    case 'file_change':
    case 'web_search':
      return [];
  }
};

const cloneTracePayload = <T>(payload: T): T =>
  cloneUnknown(payload) as T;

const cloneUnknown = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (value instanceof Date) {
    return new Date(value);
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneUnknown(entry)]),
    );
  }
  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';
