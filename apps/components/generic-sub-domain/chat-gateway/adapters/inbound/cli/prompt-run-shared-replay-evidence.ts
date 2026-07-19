import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  comparePromptRunEventEnvelopeEvidenceFiles,
} from './prompt-run-event-envelope-evidence-comparator.js';
import {
  summarizePromptRunEventEnvelopes,
  type PromptRunCapturedEvent,
  type PromptRunEventEnvelopeEvidenceRecord,
  type PromptRunEventEnvelopeSnapshot,
} from './prompt-run-event-envelope-parity.js';

export interface PromptRunSharedReplayFixture {
  readonly runId: string;
  readonly scenarioId?: string;
  readonly plan?: string;
  readonly execution?: {
    readonly provider?: string;
    readonly providerId?: string;
    readonly model?: string;
    readonly workspacePath?: string;
  };
  readonly cliEvents: readonly PromptRunCapturedEvent[];
  readonly socketEvents: readonly PromptRunCapturedEvent[];
  readonly source?: PromptRunSharedReplaySource;
}

export interface PromptRunSharedReplaySource {
  readonly kind: 'fixture' | 'stored_event_envelope_summary';
  readonly cliRunId?: string;
  readonly socketRunId?: string;
  readonly independentRunPair: boolean;
  readonly expectedBehaviorDecisionRequired: boolean;
}

export interface PromptRunSharedReplayEvidenceConfig {
  readonly fixturePath?: string;
  readonly cliEvidencePath?: string;
  readonly socketEvidencePath?: string;
  readonly replayRunId?: string;
  readonly outputDir: string;
}

export interface PromptRunSharedReplayEvidenceOutput {
  readonly cliEvidencePath: string;
  readonly socketEvidencePath: string;
  readonly comparisonPath: string;
  readonly intakePath: string;
}

export async function writePromptRunSharedReplayEvidence(
  config: PromptRunSharedReplayEvidenceConfig,
): Promise<PromptRunSharedReplayEvidenceOutput> {
  const outputDir = resolve(config.outputDir);
  const fixture = await loadSharedReplayFixture(config);
  await mkdir(outputDir, { recursive: true });
  const output = {
    cliEvidencePath: join(outputDir, 'cli-evidence.json'),
    socketEvidencePath: join(outputDir, 'socket-evidence.json'),
    comparisonPath: join(outputDir, 'comparison.json'),
    intakePath: join(outputDir, 'promotion-intake.json'),
  };
  await writeFile(
    output.cliEvidencePath,
    `${JSON.stringify(sharedReplayEvidence(fixture, 'cli'), null, 2)}\n`,
    'utf8',
  );
  await writeFile(
    output.socketEvidencePath,
    `${JSON.stringify(sharedReplayEvidence(fixture, 'socket'), null, 2)}\n`,
    'utf8',
  );
  await comparePromptRunEventEnvelopeEvidenceFiles({
    cliEvidencePath: output.cliEvidencePath,
    socketEvidencePath: output.socketEvidencePath,
    outputPath: output.comparisonPath,
    intakeOutputPath: output.intakePath,
  });
  return output;
}

async function loadSharedReplayFixture(
  config: PromptRunSharedReplayEvidenceConfig,
): Promise<PromptRunSharedReplayFixture> {
  if (config.fixturePath) {
    const fixturePath = resolve(config.fixturePath);
    return sharedReplayFixtureFromJson(
      JSON.parse(await readFile(fixturePath, 'utf8')) as unknown,
      fixturePath,
    );
  }
  if (!config.cliEvidencePath || !config.socketEvidencePath || !config.replayRunId) {
    throw new Error('--fixture or --cli-evidence, --socket-evidence, and --run-id are required.');
  }
  const cliEvidencePath = resolve(config.cliEvidencePath);
  const socketEvidencePath = resolve(config.socketEvidencePath);
  return sharedReplayFixtureFromEvidence({
    replayRunId: config.replayRunId,
    cliEvidence: evidenceRecordFromJson(
      JSON.parse(await readFile(cliEvidencePath, 'utf8')) as unknown,
      cliEvidencePath,
    ),
    socketEvidence: evidenceRecordFromJson(
      JSON.parse(await readFile(socketEvidencePath, 'utf8')) as unknown,
      socketEvidencePath,
    ),
  });
}

function sharedReplayEvidence(
  fixture: PromptRunSharedReplayFixture,
  surface: 'cli' | 'socket',
): Record<string, unknown> {
  const events = surface === 'cli' ? fixture.cliEvents : fixture.socketEvents;
  return {
    runId: fixture.runId,
    scenarioId: fixture.scenarioId,
    plan: fixture.plan,
    status: surface === 'cli'
      ? 'captured_by_chat_gateway_cli_shared_replay'
      : 'captured_by_chat_gateway_socket_shared_replay',
    execution: {
      executionSurface: surface === 'cli' ? 'local_cli_shared_replay' : 'websocket_shared_replay',
      provider: fixture.execution?.providerId ?? fixture.execution?.provider,
      model: fixture.execution?.model,
      workspacePath: fixture.execution?.workspacePath,
      completedAt: new Date().toISOString(),
      finalEventKind: finalEventKind(events),
    },
    capturedEvidence: {
      eventEnvelopeSummary: summarizePromptRunEventEnvelopes(events, surface),
      chatTraceEventLabels: events.map(event => event.event),
      runTraceEventCounts: runTraceEventCounts(events),
      missingOrMalformedEvidence: missingEvidence(events),
    },
    sharedReplaySource: fixture.source ?? {
      kind: 'fixture',
      independentRunPair: false,
      expectedBehaviorDecisionRequired: false,
    },
    notes: [
      fixture.source?.kind === 'stored_event_envelope_summary'
        ? 'Evidence JSON was generated from stored value-free event envelope summaries.'
        : 'Evidence JSON was generated from a deterministic shared replay fixture.',
      'This file is patch evidence only and does not call SubmitPrompt, change SubmitPromptRequest, or change public socket payloads.',
      ...(fixture.source?.expectedBehaviorDecisionRequired
        ? ['This replay was derived from prior evidence and requires an expected-behavior decision before product code changes.']
        : []),
    ],
  };
}

function sharedReplayFixtureFromJson(value: unknown, path: string): PromptRunSharedReplayFixture {
  const fixture = objectValue(value);
  if (!fixture) throw new Error(`Shared replay fixture must be a JSON object: ${path}`);
  const runId = stringField(fixture, 'runId');
  if (!runId) throw new Error('Shared replay fixture field `runId` is required.');
  const cliEvents = eventArray(fixture['cliEvents'], 'cliEvents');
  const socketEvents = eventArray(fixture['socketEvents'], 'socketEvents');
  if (cliEvents.length === 0 || socketEvents.length === 0) {
    throw new Error('Shared replay fixture must include at least one CLI event and one socket event.');
  }
  return {
    runId,
    scenarioId: stringField(fixture, 'scenarioId'),
    plan: stringField(fixture, 'plan'),
    execution: objectValue(fixture['execution']) as PromptRunSharedReplayFixture['execution'],
    cliEvents,
    socketEvents,
  };
}

function sharedReplayFixtureFromEvidence(input: {
  readonly replayRunId: string;
  readonly cliEvidence: PromptRunEventEnvelopeEvidenceRecord;
  readonly socketEvidence: PromptRunEventEnvelopeEvidenceRecord;
}): PromptRunSharedReplayFixture {
  const cliSnapshots = input.cliEvidence.capturedEvidence?.eventEnvelopeSummary ?? [];
  const socketSnapshots = input.socketEvidence.capturedEvidence?.eventEnvelopeSummary ?? [];
  if (cliSnapshots.length === 0 || socketSnapshots.length === 0) {
    throw new Error('CLI and socket evidence must include capturedEvidence.eventEnvelopeSummary before shared replay evidence can be derived.');
  }
  return {
    runId: input.replayRunId,
    scenarioId: input.cliEvidence.scenarioId ?? input.socketEvidence.scenarioId,
    plan: stringField(input.cliEvidence as unknown as Record<string, unknown>, 'plan')
      ?? stringField(input.socketEvidence as unknown as Record<string, unknown>, 'plan'),
    execution: {
      provider: input.cliEvidence.execution?.providerId
        ?? input.cliEvidence.execution?.provider
        ?? input.socketEvidence.execution?.providerId
        ?? input.socketEvidence.execution?.provider,
      model: input.cliEvidence.execution?.model ?? input.socketEvidence.execution?.model,
      workspacePath: input.cliEvidence.execution?.workspacePath ?? input.socketEvidence.execution?.workspacePath,
    },
    cliEvents: cliSnapshots.map(capturedEventFromEnvelopeSnapshot),
    socketEvents: socketSnapshots.map(capturedEventFromEnvelopeSnapshot),
    source: {
      kind: 'stored_event_envelope_summary',
      cliRunId: input.cliEvidence.runId,
      socketRunId: input.socketEvidence.runId,
      independentRunPair: Boolean(
        input.cliEvidence.runId
        && input.socketEvidence.runId
        && input.cliEvidence.runId !== input.socketEvidence.runId,
      ),
      expectedBehaviorDecisionRequired: true,
    },
  };
}

function evidenceRecordFromJson(value: unknown, path: string): PromptRunEventEnvelopeEvidenceRecord {
  const record = objectValue(value);
  if (!record) throw new Error(`Evidence file must contain a JSON object: ${path}`);
  return record as unknown as PromptRunEventEnvelopeEvidenceRecord;
}

function capturedEventFromEnvelopeSnapshot(
  snapshot: PromptRunEventEnvelopeSnapshot,
): PromptRunCapturedEvent {
  return {
    event: snapshot.originalLabel || snapshot.label,
    payload: payloadFromEnvelopeSnapshot(snapshot),
  };
}

function payloadFromEnvelopeSnapshot(
  snapshot: PromptRunEventEnvelopeSnapshot,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const key of snapshot.payloadKeys) {
    if (key === 'event') {
      payload.event = nestedEventPayload(snapshot);
    } else {
      payload[key] = true;
    }
  }
  if (!('event' in payload) && (snapshot.nestedEventType || snapshot.nestedEventKeys.length > 0)) {
    payload.event = nestedEventPayload(snapshot);
  }
  return payload;
}

function nestedEventPayload(snapshot: PromptRunEventEnvelopeSnapshot): Record<string, unknown> {
  const event: Record<string, unknown> = {};
  for (const key of snapshot.nestedEventKeys) {
    event[key] = key === 'type' ? (snapshot.nestedEventType ?? 'unknown') : true;
  }
  if (snapshot.nestedEventType && !('type' in event)) {
    event.type = snapshot.nestedEventType;
  }
  return event;
}

function eventArray(value: unknown, field: string): readonly PromptRunCapturedEvent[] {
  if (!Array.isArray(value)) throw new Error(`Shared replay fixture field \`${field}\` must be an array.`);
  return value.map((item, index) => {
    const event = objectValue(item);
    const eventLabel = event ? stringField(event, 'event') : undefined;
    if (!event || !eventLabel) {
      throw new Error(`Shared replay fixture field \`${field}[${index}].event\` is required.`);
    }
    return {
      event: eventLabel,
      payload: event['payload'],
    };
  });
}

function finalEventKind(events: readonly PromptRunCapturedEvent[]): string {
  const last = events[events.length - 1];
  return last?.event ?? 'no_event';
}

function runTraceEventCounts(events: readonly PromptRunCapturedEvent[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const event of events) {
    counts[event.event] = (counts[event.event] ?? 0) + 1;
  }
  return counts;
}

function missingEvidence(events: readonly PromptRunCapturedEvent[]): string | undefined {
  if (!events.some(event => event.event === 'chat_trace_event')) return 'diagnostic_trace_not_emitted';
  return undefined;
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

function stringField(record: Record<string, unknown>, field: string): string | undefined {
  const value = record[field];
  return typeof value === 'string' && value.trim() ? value : undefined;
}

export function parsePromptRunSharedReplayEvidenceArgs(
  argv: readonly string[],
): PromptRunSharedReplayEvidenceConfig {
  const options: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (!flag?.startsWith('--')) {
      throw new Error(`Unexpected argument: ${flag}`);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${flag}`);
    }
    options[flag] = value;
    index += 1;
  }
  const fixturePath = options['--fixture'];
  const cliEvidencePath = options['--cli-evidence'];
  const socketEvidencePath = options['--socket-evidence'];
  const replayRunId = options['--run-id'];
  const outputDir = options['--output-dir'];
  if (!outputDir) throw new Error('--output-dir is required.');
  if (fixturePath && (cliEvidencePath || socketEvidencePath || replayRunId)) {
    throw new Error('--fixture cannot be combined with --cli-evidence, --socket-evidence, or --run-id.');
  }
  if (!fixturePath && (!cliEvidencePath || !socketEvidencePath || !replayRunId)) {
    throw new Error('--fixture or --cli-evidence, --socket-evidence, and --run-id are required.');
  }
  return { fixturePath, cliEvidencePath, socketEvidencePath, replayRunId, outputDir };
}

export const PROMPT_RUN_SHARED_REPLAY_EVIDENCE_USAGE = `Usage:
  node dist/adapters/inbound/cli/prompt-run-shared-replay-evidence.js \\
    --fixture <shared-replay-fixture.json> \\
    --output-dir <output-directory>

  node dist/adapters/inbound/cli/prompt-run-shared-replay-evidence.js \\
    --cli-evidence <cli-evidence.json> \\
    --socket-evidence <socket-evidence.json> \\
    --run-id <shared-replay-run-id> \\
    --output-dir <output-directory>

Writes deterministic shared replay CLI/socket evidence JSON, comparison JSON, and promotion-intake JSON.
When CLI/socket evidence is provided, only value-free event envelope summaries are replayed.
This command is patch evidence only; it does not call SubmitPrompt or change public socket payloads.
`;

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    process.stdout.write(PROMPT_RUN_SHARED_REPLAY_EVIDENCE_USAGE);
    return;
  }
  const output = await writePromptRunSharedReplayEvidence(
    parsePromptRunSharedReplayEvidenceArgs(process.argv.slice(2)),
  );
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
}

const executedPath = process.argv[1] ? resolve(process.argv[1]) : undefined;
if (executedPath === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
