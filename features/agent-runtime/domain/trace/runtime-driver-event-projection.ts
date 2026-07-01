import type {
  HandoffPackageSnapshot,
} from '../handoff/handoff-package.js';
import {
  HandoffPackage,
  HandoffReloadPlanPolicy,
} from '../handoff/handoff-package.js';
import type {
  HandoffReloadPlan,
} from '../handoff/handoff-continuation.js';

export type RuntimeDriverTraceSourceEvent =
  | {
      readonly type: 'step';
      readonly label: string;
      readonly content?: string;
    }
  | {
      readonly type: 'tool';
      readonly toolName: string;
      readonly status: 'running' | 'success' | 'failed';
      readonly summary?: string;
    }
  | {
      readonly type: 'file';
      readonly action: 'explored' | 'edited';
      readonly count: number;
      readonly paths?: readonly string[];
    }
  | {
      readonly type: 'web';
      readonly action: 'fetched' | 'rendered';
      readonly url: string;
      readonly status: string;
    }
  | {
      readonly type: 'terminal';
      readonly command: string;
      readonly cwd?: string;
      readonly status: 'blocked' | 'running' | 'success' | 'failed';
      readonly stdout?: string;
      readonly stderr?: string;
      readonly exitCode?: number;
      readonly policy?: 'disabled' | 'readOnly' | 'allowed';
    };

export type RuntimeDriverStreamSourceEvent<TTraceEvent extends RuntimeDriverTraceSourceEvent = RuntimeDriverTraceSourceEvent> =
  | { readonly type: 'started' }
  | { readonly type: 'reasoning_summary_delta'; readonly text: string }
  | { readonly type: 'trace_event'; readonly event: TTraceEvent }
  | { readonly type: 'text_delta'; readonly text: string }
  | { readonly type: 'completed'; readonly text: string };

export type RuntimeDriverTraceProjectedEvent =
  | {
      readonly type: 'tool_call';
      readonly toolName: string;
      readonly status: 'running' | 'success' | 'failed';
      readonly detail?: unknown;
    }
  | { readonly type: 'model_trace'; readonly label: string; readonly detail?: unknown };

export type RuntimeDriverProjectedEvent<TOutput = unknown> =
  | RuntimeDriverTraceProjectedEvent
  | { readonly type: 'model_started'; readonly providerId: string; readonly model: string }
  | { readonly type: 'reasoning_delta'; readonly text: string }
  | { readonly type: 'text_delta'; readonly text: string }
  | { readonly type: 'output_created'; readonly output: TOutput };

export type RuntimeDriverTraceEventProfileSnapshot =
  | {
      readonly type: 'tool_call';
      readonly toolName: string;
      readonly status: 'running' | 'success' | 'failed';
      readonly sourceType: RuntimeDriverTraceSourceEvent['type'];
    }
  | {
      readonly type: 'model_trace';
      readonly label: string;
      readonly sourceType: RuntimeDriverTraceSourceEvent['type'];
    };

type RuntimeDriverToolTraceSourceEvent = Extract<
  RuntimeDriverTraceSourceEvent,
  { readonly type: 'tool' | 'terminal' | 'web' | 'file' }
>;

export interface RuntimeDriverToolCallProfileSnapshot {
  readonly toolName: string;
  readonly status: 'running' | 'success' | 'failed';
  readonly sourceType: RuntimeDriverToolTraceSourceEvent['type'];
}

export class RuntimeDriverToolCallProfile {
  private constructor(private readonly value: RuntimeDriverToolCallProfileSnapshot) {}

  static from(event: RuntimeDriverToolTraceSourceEvent): RuntimeDriverToolCallProfile {
    if (event.type === 'tool') {
      return RuntimeDriverToolCallProfile.toolEventProfile(event);
    }

    if (event.type === 'terminal') {
      return RuntimeDriverToolCallProfile.terminalEventProfile(event);
    }

    if (event.type === 'web') {
      return RuntimeDriverToolCallProfile.webEventProfile(event);
    }

    return RuntimeDriverToolCallProfile.fileEventProfile(event);
  }

  private static toolEventProfile(
    event: Extract<RuntimeDriverToolTraceSourceEvent, { readonly type: 'tool' }>,
  ): RuntimeDriverToolCallProfile {
    return new RuntimeDriverToolCallProfile({
      toolName: event.toolName,
      status: event.status,
      sourceType: event.type,
    });
  }

  private static terminalEventProfile(
    event: Extract<RuntimeDriverToolTraceSourceEvent, { readonly type: 'terminal' }>,
  ): RuntimeDriverToolCallProfile {
    return new RuntimeDriverToolCallProfile({
      toolName: 'terminal',
      status: RuntimeDriverToolCallProfile.terminalStatus(event),
      sourceType: event.type,
    });
  }

  private static webEventProfile(
    event: Extract<RuntimeDriverToolTraceSourceEvent, { readonly type: 'web' }>,
  ): RuntimeDriverToolCallProfile {
    return new RuntimeDriverToolCallProfile({
      toolName: 'web_fetch',
      status: RuntimeDriverToolCallProfile.webStatus(event),
      sourceType: event.type,
    });
  }

  private static fileEventProfile(
    event: Extract<RuntimeDriverToolTraceSourceEvent, { readonly type: 'file' }>,
  ): RuntimeDriverToolCallProfile {
    return new RuntimeDriverToolCallProfile({
      toolName: RuntimeDriverToolCallProfile.fileToolName(event),
      status: 'success',
      sourceType: event.type,
    });
  }

  private static terminalStatus(
    event: Extract<RuntimeDriverToolTraceSourceEvent, { readonly type: 'terminal' }>,
  ): RuntimeDriverToolCallProfileSnapshot['status'] {
    return event.status === 'blocked' ? 'failed' : event.status;
  }

  private static webStatus(
    event: Extract<RuntimeDriverToolTraceSourceEvent, { readonly type: 'web' }>,
  ): RuntimeDriverToolCallProfileSnapshot['status'] {
    return event.status === 'failed' ? 'failed' : 'success';
  }

  private static fileToolName(
    event: Extract<RuntimeDriverToolTraceSourceEvent, { readonly type: 'file' }>,
  ): string {
    return event.action === 'edited' ? 'file_edit' : 'file_read';
  }

  toolName(): string {
    return this.value.toolName;
  }

  status(): 'running' | 'success' | 'failed' {
    return this.value.status;
  }

  sourceType(): RuntimeDriverToolTraceSourceEvent['type'] {
    return this.value.sourceType;
  }

  snapshot(): RuntimeDriverToolCallProfileSnapshot {
    return { ...this.value };
  }
}

export type RuntimeDriverSessionEvent<TOutput = unknown> =
  | { readonly type: 'driver_selected'; readonly surface: string; readonly reason: string }
  | { readonly type: 'runtime_manifest_snapshot'; readonly manifest: unknown }
  | { readonly type: 'context_assembly'; readonly assemblyPlan: unknown }
  | { readonly type: 'runtime_tools_projected'; readonly projection: unknown }
  | { readonly type: 'context_inspection'; readonly report: unknown }
  | { readonly type: 'continuation_loaded'; readonly state: unknown }
  | { readonly type: 'handoff_package_created'; readonly package: unknown }
  | { readonly type: 'handoff_reload_loaded'; readonly plan: unknown; readonly packageId: string }
  | { readonly type: 'handoff_reload_deferred'; readonly plan: unknown; readonly reason: string }
  | { readonly type: 'guardrail'; readonly decision: unknown }
  | RuntimeDriverProjectedEvent<TOutput>
  | { readonly type: 'workflow_observation_recorded'; readonly observation: unknown };

export class RuntimeDriverEventRecord<TEvent = RuntimeDriverSessionEvent> {
  private constructor(private readonly value: TEvent) {}

  static from<TEvent>(event: TEvent): RuntimeDriverEventRecord<TEvent> {
    return new RuntimeDriverEventRecord(cloneProjectionDetail(event));
  }

  event(): TEvent {
    return cloneProjectionDetail(this.value);
  }
}

export class RuntimeDriverInitialEvents<TEvent = RuntimeDriverSessionEvent> {
  private constructor(private readonly eventsValue: readonly TEvent[]) {}

  static from<TEvent>(
    events: readonly TEvent[],
  ): RuntimeDriverInitialEvents<TEvent> {
    return new RuntimeDriverInitialEvents(
      events.map(event => RuntimeDriverEventRecord.from(event).event()),
    );
  }

  events(): readonly TEvent[] {
    return this.eventsValue.map(event => RuntimeDriverEventRecord.from(event).event());
  }
}

export interface RuntimeDriverContinuationEventSource {
  readonly continuationState?: unknown;
}

export class RuntimeDriverContinuationEvents {
  private constructor(private readonly source: RuntimeDriverContinuationEventSource) {}

  static from(source: RuntimeDriverContinuationEventSource): RuntimeDriverContinuationEvents {
    return new RuntimeDriverContinuationEvents({
      continuationState: source.continuationState
        ? cloneProjectionDetail(source.continuationState)
        : undefined,
    });
  }

  events(): readonly RuntimeDriverSessionEvent[] {
    if (!this.source.continuationState) return [];
    return [{
      type: 'continuation_loaded',
      state: cloneProjectionDetail(this.source.continuationState),
    }];
  }
}

export interface RuntimeDriverHandoffEventSource {
  readonly handoffPackage?: HandoffPackageSnapshot;
  readonly handoffReloadPlan?: HandoffReloadPlan;
}

export class RuntimeDriverHandoffEvents {
  private constructor(private readonly source: RuntimeDriverHandoffEventSource) {}

  static from(source: RuntimeDriverHandoffEventSource): RuntimeDriverHandoffEvents {
    return new RuntimeDriverHandoffEvents({
      handoffPackage: source.handoffPackage
        ? cloneProjectionDetail(source.handoffPackage)
        : undefined,
      handoffReloadPlan: source.handoffReloadPlan
        ? cloneProjectionDetail(source.handoffReloadPlan)
        : undefined,
    });
  }

  events(): readonly RuntimeDriverSessionEvent[] {
    const materializedEvents = this.materializedPackageEvents();
    if (materializedEvents.length > 0) {
      return materializedEvents;
    }

    return this.deferredReloadEvents();
  }

  private materializedPackageEvents(): readonly RuntimeDriverSessionEvent[] {
    const handoffPackage = this.source.handoffPackage;
    if (!handoffPackage) {
      return [];
    }

    return [
      this.packageCreatedEvent(handoffPackage),
      ...this.loadedReloadEvents(handoffPackage),
    ];
  }

  private packageCreatedEvent(handoffPackage: HandoffPackageSnapshot): RuntimeDriverSessionEvent {
    return {
      type: 'handoff_package_created',
      package: cloneProjectionDetail(handoffPackage),
    };
  }

  private loadedReloadEvents(handoffPackage: HandoffPackageSnapshot): readonly RuntimeDriverSessionEvent[] {
    const observation = HandoffPackage.fromSnapshot(handoffPackage).transferObservation();
    const reloadPlan = observation.reloadPlan();

    if (!this.shouldRecordLoadedReloadEvent({ reloadPlan, hasReloadRequests: observation.hasReloadRequests() })) {
      return [];
    }

    return [{
      type: 'handoff_reload_loaded',
      plan: reloadPlan,
      packageId: observation.packageId(),
    }];
  }

  private shouldRecordLoadedReloadEvent(input: {
    readonly reloadPlan: HandoffReloadPlan | undefined;
    readonly hasReloadRequests: boolean;
  }): input is {
    readonly reloadPlan: HandoffReloadPlan;
    readonly hasReloadRequests: true;
  } {
    return input.reloadPlan !== undefined && input.hasReloadRequests;
  }

  private deferredReloadEvents(): readonly RuntimeDriverSessionEvent[] {
    const handoffReloadPlan = this.source.handoffReloadPlan;
    if (!handoffReloadPlan) {
      return [];
    }

    const requirement = HandoffReloadPlanPolicy.from(handoffReloadPlan).requirement();
    if (!this.shouldRecordDeferredReloadEvent(requirement)) {
      return [];
    }

    return [{
      type: 'handoff_reload_deferred',
      plan: cloneProjectionDetail(handoffReloadPlan),
      reason: 'handoff package was not materialized for this runtime route',
    }];
  }

  private shouldRecordDeferredReloadEvent(requirement: {
    readonly hasReloadRequests: () => boolean;
  }): boolean {
    return requirement.hasReloadRequests();
  }
}

export class RuntimeDriverTraceEventProfile {
  private constructor(private readonly value: RuntimeDriverTraceEventProfileSnapshot) {}

  static from(event: RuntimeDriverTraceSourceEvent): RuntimeDriverTraceEventProfile {
    if (isRuntimeDriverToolTraceEvent(event)) {
      const toolCall = RuntimeDriverToolCallProfile.from(event);
      return new RuntimeDriverTraceEventProfile({
        type: 'tool_call',
        toolName: toolCall.toolName(),
        status: toolCall.status(),
        sourceType: toolCall.sourceType(),
      });
    }

    return new RuntimeDriverTraceEventProfile({
      type: 'model_trace',
      label: event.label,
      sourceType: event.type,
    });
  }

  isToolCall(): boolean {
    return this.value.type === 'tool_call';
  }

  toolName(): string | undefined {
    return this.value.type === 'tool_call' ? this.value.toolName : undefined;
  }

  status(): 'running' | 'success' | 'failed' | undefined {
    return this.value.type === 'tool_call' ? this.value.status : undefined;
  }

  label(): string | undefined {
    return this.value.type === 'model_trace' ? this.value.label : undefined;
  }

  snapshot(): RuntimeDriverTraceEventProfileSnapshot {
    return { ...this.value };
  }
}

function isRuntimeDriverToolTraceEvent(
  event: RuntimeDriverTraceSourceEvent,
): event is RuntimeDriverToolTraceSourceEvent {
  return event.type === 'tool' ||
    event.type === 'terminal' ||
    event.type === 'web' ||
    event.type === 'file';
}

export class RuntimeDriverEventProjection {
  static fromTraceEvent(event: RuntimeDriverTraceSourceEvent): RuntimeDriverTraceProjectedEvent {
    const profile = RuntimeDriverTraceEventProfile.from(event);
    const snapshot = profile.snapshot();
    if (snapshot.type === 'tool_call') {
      return {
        type: 'tool_call',
        toolName: snapshot.toolName,
        status: snapshot.status,
        detail: cloneProjectionDetail(event),
      };
    }

    return {
      type: 'model_trace',
      label: snapshot.label,
      detail: cloneProjectionDetail(event),
    };
  }

  static fromStreamEvent<TOutput>(input: {
    readonly event: RuntimeDriverStreamSourceEvent;
    readonly providerId: string;
    readonly model: string;
    readonly output?: TOutput;
  }): RuntimeDriverProjectedEvent<TOutput> | undefined {
    const { event } = input;
    if (event.type === 'started') {
      return RuntimeDriverEventProjection.modelStartedEvent<TOutput>(input);
    }
    if (event.type === 'reasoning_summary_delta') {
      return RuntimeDriverEventProjection.reasoningDeltaEvent<TOutput>(event);
    }
    if (event.type === 'trace_event') {
      return RuntimeDriverEventProjection.fromTraceEvent(event.event);
    }
    if (event.type === 'text_delta') {
      return RuntimeDriverEventProjection.textDeltaEvent<TOutput>(event);
    }
    return RuntimeDriverStreamCompletion.fromEvent(event).outputEvent(input.output);
  }

  private static modelStartedEvent<TOutput>(input: {
    readonly providerId: string;
    readonly model: string;
  }): RuntimeDriverProjectedEvent<TOutput> {
    return {
      type: 'model_started',
      providerId: input.providerId,
      model: input.model,
    };
  }

  private static reasoningDeltaEvent<TOutput>(
    event: Extract<RuntimeDriverStreamSourceEvent, { readonly type: 'reasoning_summary_delta' }>,
  ): RuntimeDriverProjectedEvent<TOutput> {
    return {
      type: 'reasoning_delta',
      text: event.text,
    };
  }

  private static textDeltaEvent<TOutput>(
    event: Extract<RuntimeDriverStreamSourceEvent, { readonly type: 'text_delta' }>,
  ): RuntimeDriverProjectedEvent<TOutput> {
    return {
      type: 'text_delta',
      text: event.text,
    };
  }

}

export class RuntimeDriverStreamCompletion {
  private constructor(private readonly completedText?: string) {}

  static fromEvent(event: RuntimeDriverStreamSourceEvent): RuntimeDriverStreamCompletion {
    return new RuntimeDriverStreamCompletion(
      event.type === 'completed' ? event.text : undefined,
    );
  }

  completed(): boolean {
    return this.completedText !== undefined;
  }

  text(): string | undefined {
    return this.completedText;
  }

  outputText(): string | undefined {
    return this.completedText;
  }

  outputEvent<TOutput>(output: TOutput | undefined): RuntimeDriverProjectedEvent<TOutput> | undefined {
    if (!this.completed() || output === undefined) {
      return undefined;
    }

    return {
      type: 'output_created',
      output: cloneProjectionDetail(output),
    };
  }
}

export class RuntimeDriverSessionOutput<TOutput = unknown> {
  private constructor(private readonly value?: TOutput) {}

  static empty<TOutput>(): RuntimeDriverSessionOutput<TOutput> {
    return new RuntimeDriverSessionOutput<TOutput>();
  }

  static fromEvent<TOutput>(event: {
    readonly type: string;
    readonly output?: TOutput;
  }): RuntimeDriverSessionOutput<TOutput> {
    if (event.type !== 'output_created' || event.output === undefined) {
      return RuntimeDriverSessionOutput.empty<TOutput>();
    }

    return new RuntimeDriverSessionOutput<TOutput>(
      cloneProjectionDetail(event.output),
    );
  }

  created(): boolean {
    return this.value !== undefined;
  }

  output(): TOutput | undefined {
    return this.value === undefined
      ? undefined
      : cloneProjectionDetail(this.value);
  }

  outputOr(defaultOutput: TOutput): TOutput {
    return this.value === undefined
      ? cloneProjectionDetail(defaultOutput)
      : cloneProjectionDetail(this.value);
  }
}

export interface RuntimeDriverSessionResultSnapshot<TOutput = unknown, TEvent = RuntimeDriverSessionEvent<TOutput>> {
  readonly runId: string;
  readonly surface: string;
  readonly output: TOutput;
  readonly events: readonly TEvent[];
}

export class RuntimeDriverSessionResult<
  TOutput = unknown,
  TEvent extends RuntimeDriverSessionEvent<TOutput> = RuntimeDriverSessionEvent<TOutput>,
> {
  private constructor(private readonly value: RuntimeDriverSessionResultSnapshot<TOutput, TEvent>) {}

  static from<
    TOutput,
    TEvent extends RuntimeDriverSessionEvent<TOutput> = RuntimeDriverSessionEvent<TOutput>,
  >(input: {
    readonly runId: string;
    readonly surface: string;
    readonly output: TOutput;
    readonly events: readonly TEvent[];
  }): RuntimeDriverSessionResult<TOutput, TEvent> {
    return new RuntimeDriverSessionResult<TOutput, TEvent>({
      runId: input.runId,
      surface: input.surface,
      output: cloneProjectionDetail(input.output),
      events: input.events.map(event => cloneProjectionDetail(event)),
    });
  }

  snapshot(): RuntimeDriverSessionResultSnapshot<TOutput, TEvent> {
    return {
      runId: this.value.runId,
      surface: this.value.surface,
      output: cloneProjectionDetail(this.value.output),
      events: this.value.events.map(event => cloneProjectionDetail(event)),
    };
  }
}

export class RuntimeDriverSessionEventCollection<
  TOutput = unknown,
  TEvent extends RuntimeDriverSessionEvent<TOutput> = RuntimeDriverSessionEvent<TOutput>,
> {
  private readonly recordedEvents: TEvent[] = [];
  private lastOutput = RuntimeDriverSessionOutput.empty<TOutput>();

  static empty<
    TOutput,
    TEvent extends RuntimeDriverSessionEvent<TOutput> = RuntimeDriverSessionEvent<TOutput>,
  >(): RuntimeDriverSessionEventCollection<TOutput, TEvent> {
    return new RuntimeDriverSessionEventCollection<TOutput, TEvent>();
  }

  record(event: TEvent): void {
    const recordedEvent = cloneProjectionDetail(event);
    this.recordedEvents.push(recordedEvent);
    this.rememberOutputFrom(recordedEvent);
  }

  sessionOutput(): RuntimeDriverSessionOutput<TOutput> {
    return this.lastOutput;
  }

  events(): readonly TEvent[] {
    return this.recordedEvents.map(event => cloneProjectionDetail(event));
  }

  sessionResult(input: {
    readonly runId: string;
    readonly surface: string;
    readonly defaultOutput: TOutput;
  }): RuntimeDriverSessionResult<TOutput, TEvent> {
    return RuntimeDriverSessionResult.from({
      runId: input.runId,
      surface: input.surface,
      output: this.sessionOutput().outputOr(input.defaultOutput),
      events: this.events(),
    });
  }

  private rememberOutputFrom(event: TEvent): void {
    const eventOutput = RuntimeDriverSessionOutput.fromEvent<TOutput>(event);

    if (!eventOutput.created()) {
      return;
    }

    this.lastOutput = eventOutput;
  }
}

const cloneProjectionDetail = <T>(detail: T): T =>
  cloneUnknown(detail) as T;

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
