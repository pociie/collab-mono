import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import type {
  ChatPromptClientConnectionPort,
} from '../../../application/ports/client/chat-client-port.js';
import {
  summarizePromptRunEventEnvelopes,
  type PromptRunCapturedEvent,
  type PromptRunDirectDownstreamParityEvidence,
  type PromptRunEventEnvelopeSnapshot,
  type PromptRunParityScenarioIdentity,
} from '../cli/prompt-run-event-envelope-parity.js';

export interface PromptRunSocketEvidenceCaptureConfig extends PromptRunParityScenarioIdentity {
  readonly runId: string;
  readonly plan?: string;
  readonly socketId?: string;
  readonly directDownstreamParityEvidence?: PromptRunDirectDownstreamParityEvidence;
}

export interface PromptRunSocketEvidence {
  readonly runId: string;
  readonly scenarioId?: string;
  readonly plan?: string;
  readonly status: 'captured_by_chat_gateway_socket';
  readonly execution: {
    readonly executionSurface: 'websocket';
    readonly provider?: string;
    readonly model?: string;
    readonly workspacePath?: string;
    readonly completedAt: string;
    readonly finalEventKind: string;
  };
  readonly capturedEvidence: {
    readonly eventEnvelopeSummary: readonly PromptRunEventEnvelopeSnapshot[];
    readonly directDownstreamParityEvidence?: PromptRunDirectDownstreamParityEvidence;
    readonly chatTraceEventLabels: readonly string[];
    readonly runTraceEventCounts: Record<string, number>;
    readonly missingOrMalformedEvidence?: string;
  };
  readonly notes: readonly string[];
}

export interface PromptRunSocketEvidenceCapture {
  readonly client: ChatPromptClientConnectionPort;
  readonly events: () => readonly PromptRunCapturedEvent[];
  readonly evidence: () => PromptRunSocketEvidence;
}

export interface PromptRunSocketEvidenceWriteConfig {
  readonly outputPath: string;
  readonly evidence: PromptRunSocketEvidence;
}

export function createPromptRunSocketEvidenceCapture(
  config: PromptRunSocketEvidenceCaptureConfig,
): PromptRunSocketEvidenceCapture {
  const events: PromptRunCapturedEvent[] = [];
  const client: ChatPromptClientConnectionPort = {
    id: config.socketId ?? `socket-evidence-${config.runId}`,
    emit(event, payload) {
      events.push({ event, payload });
    },
  };

  return {
    client,
    events: () => [...events],
    evidence: () => createSocketEvidence(config, events),
  };
}

export async function writePromptRunSocketEvidence(
  config: PromptRunSocketEvidenceWriteConfig,
): Promise<string> {
  const outputPath = resolve(config.outputPath);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(config.evidence, null, 2)}\n`, 'utf8');
  return outputPath;
}

function createSocketEvidence(
  config: PromptRunSocketEvidenceCaptureConfig,
  events: readonly PromptRunCapturedEvent[],
): PromptRunSocketEvidence {
  return {
    runId: config.runId,
    scenarioId: config.scenarioId,
    plan: config.plan,
    status: 'captured_by_chat_gateway_socket',
    execution: {
      executionSurface: 'websocket',
      provider: config.providerId,
      model: config.model,
      workspacePath: config.workspacePath,
      completedAt: new Date().toISOString(),
      finalEventKind: finalEventKind(events),
    },
    capturedEvidence: {
      eventEnvelopeSummary: summarizePromptRunEventEnvelopes(events, 'socket'),
      directDownstreamParityEvidence: config.directDownstreamParityEvidence,
      chatTraceEventLabels: events.map(event => event.event),
      runTraceEventCounts: runTraceEventCounts(events),
      missingOrMalformedEvidence: missingEvidence(events),
    },
    notes: [
      'Evidence JSON was generated from chat-gateway socket event capture.',
      'This file is patch evidence and must not change SubmitPromptRequest or public socket payloads.',
    ],
  };
}

function finalEventKind(events: readonly PromptRunCapturedEvent[]): string {
  if (events.some(event => event.event === 'chat_reply')) return 'chat_reply';
  if (events.some(event => event.event === 'chat_reply_error')) return 'chat_reply_error';
  if (events.some(event => event.event === 'approval_requested')) return 'approval_requested';
  if (events.some(event => event.event === 'coordination_requested')) return 'coordination_requested';
  if (events.some(event => event.event === 'negotiation_session_started')) return 'negotiation_session_started';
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
  if (events.length === 0) return 'no_socket_events_captured';
  if (!events.some(event => event.event === 'chat_trace_event')) return 'diagnostic_trace_not_emitted';
  return undefined;
}
