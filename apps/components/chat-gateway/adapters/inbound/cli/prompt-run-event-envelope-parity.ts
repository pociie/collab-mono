export interface PromptRunCapturedEvent {
  readonly event: string;
  readonly payload: unknown;
}

export type PromptRunEvidenceSurface = 'cli' | 'socket';

export interface PromptRunParityScenarioIdentity {
  readonly scenarioId?: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly workspacePath?: string;
}

export interface PromptRunEventEnvelopeSnapshot {
  readonly surface: PromptRunEvidenceSurface;
  readonly label: string;
  readonly originalLabel: string;
  readonly payloadKeys: readonly string[];
  readonly nestedEventKeys: readonly string[];
  readonly nestedEventType?: string;
  readonly publicContractGateRequired: boolean;
}

export interface PromptRunDirectDownstreamParityEvidence {
  readonly kind: 'paired_cli_socket_same_execution';
  readonly captureId: string;
}

export interface PromptRunEventEnvelopeComparisonInput {
  readonly cliEvents: readonly PromptRunCapturedEvent[];
  readonly socketEvents: readonly PromptRunCapturedEvent[];
  readonly cliScenario?: PromptRunParityScenarioIdentity;
  readonly socketScenario?: PromptRunParityScenarioIdentity;
}

export interface PromptRunEventEnvelopeEvidenceRecord {
  readonly runId?: string;
  readonly scenarioId?: string;
  readonly execution?: {
    readonly provider?: string;
    readonly providerId?: string;
    readonly model?: string;
    readonly workspacePath?: string;
  };
  readonly capturedEvidence?: {
    readonly eventEnvelopeSummary?: readonly PromptRunEventEnvelopeSnapshot[];
    readonly missingOrMalformedEvidence?: string;
    readonly directDownstreamParityEvidence?: PromptRunDirectDownstreamParityEvidence;
  };
  readonly sharedReplaySource?: {
    readonly kind?: string;
    readonly cliRunId?: string;
    readonly socketRunId?: string;
    readonly independentRunPair?: boolean;
    readonly expectedBehaviorDecisionRequired?: boolean;
  };
}

export interface PromptRunEventEnvelopeEvidenceComparisonInput {
  readonly cliEvidence: PromptRunEventEnvelopeEvidenceRecord;
  readonly socketEvidence: PromptRunEventEnvelopeEvidenceRecord;
}

export type PromptRunEventEnvelopeComparisonStatus =
  | 'match'
  | 'drift_detected'
  | 'inconclusive';

export type PromptRunEventEnvelopeDriftClassification =
  | 'no_drift'
  | 'patch_owned_drift'
  | 'public_contract_gate_required'
  | 'missing_capture_evidence'
  | 'out_of_scope';

export interface PromptRunEventEnvelopeDrift {
  readonly finding: string;
  readonly classification: PromptRunEventEnvelopeDriftClassification;
  readonly owner: string;
  readonly observedEvidence: string;
  readonly expectedBehavior: string;
}

export interface PromptRunEventEnvelopeComparison {
  readonly status: PromptRunEventEnvelopeComparisonStatus;
  readonly classification: PromptRunEventEnvelopeDriftClassification;
  readonly cliEventEnvelopes: readonly PromptRunEventEnvelopeSnapshot[];
  readonly socketEventEnvelopes: readonly PromptRunEventEnvelopeSnapshot[];
  readonly comparedEventCount: number;
  readonly findings: readonly PromptRunEventEnvelopeDrift[];
}

const EVENT_LABEL_ALIASES: Readonly<Record<string, string>> = {
  reply_started: 'chat_reply_started',
  reply_delta: 'chat_reply_delta',
  reasoning_delta: 'chat_reasoning_delta',
  reply_completed: 'chat_reply',
  reply_error: 'chat_reply_error',
};

const PUBLIC_DIAGNOSTIC_FIELDS = new Set([
  'routeWorkflowExpectation',
  'routeContract',
  'routeExecutionExpectation',
  'runtimeManifest',
  'runtimeManifestSummary',
]);

export function summarizePromptRunEventEnvelopes(
  events: readonly PromptRunCapturedEvent[],
  surface: PromptRunEvidenceSurface,
): readonly PromptRunEventEnvelopeSnapshot[] {
  return events.map(event => {
    const payload = objectValue(event.payload);
    const nestedEvent = objectValue(payload?.['event']);
    const payloadKeys = sortedKeys(payload);
    const nestedEventKeys = sortedKeys(nestedEvent);
    return {
      surface,
      label: canonicalEventLabel(event.event),
      originalLabel: event.event,
      payloadKeys,
      nestedEventKeys,
      nestedEventType: stringValue(nestedEvent?.['type']),
      publicContractGateRequired: payloadKeys.some(key => PUBLIC_DIAGNOSTIC_FIELDS.has(key)),
    };
  });
}

export function comparePromptRunEventEnvelopes(
  input: PromptRunEventEnvelopeComparisonInput,
): PromptRunEventEnvelopeComparison {
  const cliEventEnvelopes = summarizePromptRunEventEnvelopes(input.cliEvents, 'cli');
  const socketEventEnvelopes = summarizePromptRunEventEnvelopes(input.socketEvents, 'socket');
  const findings: PromptRunEventEnvelopeDrift[] = [];

  findings.push(...scenarioIdentityFindings(input.cliScenario, input.socketScenario));
  if (input.cliEvents.length === 0 || input.socketEvents.length === 0) {
    findings.push({
      finding: 'missing_capture_evidence',
      classification: 'missing_capture_evidence',
      owner: 'chat-gateway patch evidence',
      observedEvidence: `cliEvents=${input.cliEvents.length}; socketEvents=${input.socketEvents.length}`,
      expectedBehavior: 'Comparable CLI and socket captures must both be present before classifying parity drift.',
    });
  }

  if (findings.some(finding => finding.classification === 'out_of_scope' || finding.classification === 'missing_capture_evidence')) {
    return comparisonResult('inconclusive', cliEventEnvelopes, socketEventEnvelopes, findings);
  }

  findings.push(...eventLabelFindings(cliEventEnvelopes, socketEventEnvelopes));
  findings.push(...eventEnvelopeShapeFindings(cliEventEnvelopes, socketEventEnvelopes));
  findings.push(...publicContractFindings(socketEventEnvelopes));

  return comparisonResult(
    statusForFindings(findings),
    cliEventEnvelopes,
    socketEventEnvelopes,
    findings,
  );
}

export function comparePromptRunEventEnvelopeEvidence(
  input: PromptRunEventEnvelopeEvidenceComparisonInput,
): PromptRunEventEnvelopeComparison {
  const cliEventEnvelopes = normalizeEvidenceSnapshots(
    input.cliEvidence.capturedEvidence?.eventEnvelopeSummary ?? [],
    'cli',
  );
  const socketEventEnvelopes = normalizeEvidenceSnapshots(
    input.socketEvidence.capturedEvidence?.eventEnvelopeSummary ?? [],
    'socket',
  );
  const findings: PromptRunEventEnvelopeDrift[] = [
    ...scenarioIdentityFindings(
      scenarioIdentityFromEvidence(input.cliEvidence),
      scenarioIdentityFromEvidence(input.socketEvidence),
    ),
    ...capturedEvidenceFindings('cli', input.cliEvidence, cliEventEnvelopes),
    ...capturedEvidenceFindings('socket', input.socketEvidence, socketEventEnvelopes),
  ];

  if (findings.some(finding => finding.classification === 'out_of_scope' || finding.classification === 'missing_capture_evidence')) {
    return comparisonResult('inconclusive', cliEventEnvelopes, socketEventEnvelopes, findings);
  }

  const comparisonFindings = [
    ...eventLabelFindings(cliEventEnvelopes, socketEventEnvelopes),
    ...eventEnvelopeShapeFindings(cliEventEnvelopes, socketEventEnvelopes),
    ...publicContractFindings(socketEventEnvelopes),
  ];
  findings.push(...unverifiedLiveRunCountFindings(
    input.cliEvidence,
    input.socketEvidence,
    comparisonFindings,
  ));

  return comparisonResult(
    statusForFindings(findings),
    cliEventEnvelopes,
    socketEventEnvelopes,
    findings,
  );
}

function comparisonResult(
  status: PromptRunEventEnvelopeComparisonStatus,
  cliEventEnvelopes: readonly PromptRunEventEnvelopeSnapshot[],
  socketEventEnvelopes: readonly PromptRunEventEnvelopeSnapshot[],
  findings: readonly PromptRunEventEnvelopeDrift[],
): PromptRunEventEnvelopeComparison {
  return {
    status,
    classification: comparisonClassification(findings),
    cliEventEnvelopes,
    socketEventEnvelopes,
    comparedEventCount: Math.min(cliEventEnvelopes.length, socketEventEnvelopes.length),
    findings,
  };
}

function comparisonClassification(
  findings: readonly PromptRunEventEnvelopeDrift[],
): PromptRunEventEnvelopeDriftClassification {
  if (findings.some(finding => finding.classification === 'public_contract_gate_required')) {
    return 'public_contract_gate_required';
  }
  if (findings.some(finding => finding.classification === 'out_of_scope')) return 'out_of_scope';
  if (findings.some(finding => finding.classification === 'missing_capture_evidence')) {
    return 'missing_capture_evidence';
  }
  if (findings.length > 0) return 'patch_owned_drift';
  return 'no_drift';
}

function statusForFindings(
  findings: readonly PromptRunEventEnvelopeDrift[],
): PromptRunEventEnvelopeComparisonStatus {
  if (findings.some(finding => (
    finding.classification === 'out_of_scope'
    || finding.classification === 'missing_capture_evidence'
  ))) {
    return 'inconclusive';
  }
  return findings.length > 0 ? 'drift_detected' : 'match';
}

function normalizeEvidenceSnapshots(
  snapshots: readonly PromptRunEventEnvelopeSnapshot[],
  surface: PromptRunEvidenceSurface,
): readonly PromptRunEventEnvelopeSnapshot[] {
  return snapshots.map(snapshot => {
    const payloadKeys = [...snapshot.payloadKeys].sort();
    return {
      surface,
      label: canonicalEventLabel(snapshot.label || snapshot.originalLabel),
      originalLabel: snapshot.originalLabel || snapshot.label,
      payloadKeys,
      nestedEventKeys: [...snapshot.nestedEventKeys].sort(),
      nestedEventType: snapshot.nestedEventType,
      publicContractGateRequired: snapshot.publicContractGateRequired
        || payloadKeys.some(key => PUBLIC_DIAGNOSTIC_FIELDS.has(key)),
    };
  });
}

function scenarioIdentityFromEvidence(
  evidence: PromptRunEventEnvelopeEvidenceRecord,
): PromptRunParityScenarioIdentity {
  return {
    scenarioId: evidence.scenarioId,
    providerId: evidence.execution?.providerId ?? evidence.execution?.provider,
    model: evidence.execution?.model,
    workspacePath: evidence.execution?.workspacePath,
  };
}

function capturedEvidenceFindings(
  surface: PromptRunEvidenceSurface,
  evidence: PromptRunEventEnvelopeEvidenceRecord,
  snapshots: readonly PromptRunEventEnvelopeSnapshot[],
): readonly PromptRunEventEnvelopeDrift[] {
  const findings: PromptRunEventEnvelopeDrift[] = [];
  if (snapshots.length === 0) {
    findings.push({
      finding: 'missing_capture_evidence',
      classification: 'missing_capture_evidence',
      owner: 'chat-gateway patch evidence',
      observedEvidence: `${surface} eventEnvelopeSummary=0`,
      expectedBehavior: 'CLI and socket evidence records must both include event envelope summaries before classifying parity drift.',
    });
  }
  const missingOrMalformedEvidence = evidence.capturedEvidence?.missingOrMalformedEvidence;
  if (missingOrMalformedEvidence) {
    findings.push({
      finding: 'missing_or_malformed_capture_evidence',
      classification: 'missing_capture_evidence',
      owner: 'chat-gateway patch evidence',
      observedEvidence: `${surface}: ${missingOrMalformedEvidence}`,
      expectedBehavior: 'Capture records must be complete enough to compare prompt-run event envelopes.',
    });
  }
  return findings;
}

function unverifiedLiveRunCountFindings(
  cliEvidence: PromptRunEventEnvelopeEvidenceRecord,
  socketEvidence: PromptRunEventEnvelopeEvidenceRecord,
  findings: readonly PromptRunEventEnvelopeDrift[],
): readonly PromptRunEventEnvelopeDrift[] {
  if (hasDirectSameRunCaptureProof(cliEvidence, socketEvidence)) return findings;
  if (hasSharedReplaySource(cliEvidence, socketEvidence)) return findings;
  if (!findings.length || !findings.every(isBehaviorCountFinding)) return findings;
  const sameRunId = Boolean(
    cliEvidence.runId
    && socketEvidence.runId
    && cliEvidence.runId === socketEvidence.runId,
  );
  return findings.map(finding => ({
    ...finding,
    finding: unverifiedLiveRunFindingName(finding, sameRunId),
    classification: 'missing_capture_evidence',
    owner: 'chat-gateway patch evidence',
    expectedBehavior: sameRunId
      ? 'Matching user-supplied run ids are not direct proof by themselves; evidence must include paired same-execution capture proof, deterministic shared replay, or repeated stable live captures before opening a drift fix.'
      : 'A single independent CLI/socket live run pair cannot prove transport parity drift from count-only behavior differences; use a deterministic fixture, shared replay, or repeated stable live captures before opening a drift fix.',
  }));
}

function unverifiedLiveRunFindingName(
  finding: PromptRunEventEnvelopeDrift,
  sameRunId: boolean,
): string {
  if (sameRunId) {
    return finding.finding === 'run_trace_event_type_count_drift'
      ? 'unverified_same_run_trace_type_count_drift'
      : 'unverified_same_run_event_label_count_drift';
  }
  return finding.finding === 'run_trace_event_type_count_drift'
    ? 'single_independent_run_trace_type_count_drift'
    : 'single_independent_run_event_label_count_drift';
}

function hasSharedReplaySource(
  cliEvidence: PromptRunEventEnvelopeEvidenceRecord,
  socketEvidence: PromptRunEventEnvelopeEvidenceRecord,
): boolean {
  return Boolean(cliEvidence.sharedReplaySource ?? socketEvidence.sharedReplaySource);
}

export function hasDirectSameRunCaptureProof(
  cliEvidence: PromptRunEventEnvelopeEvidenceRecord,
  socketEvidence: PromptRunEventEnvelopeEvidenceRecord,
): boolean {
  const cliProof = cliEvidence.capturedEvidence?.directDownstreamParityEvidence;
  const socketProof = socketEvidence.capturedEvidence?.directDownstreamParityEvidence;
  return Boolean(
    cliEvidence.runId
    && socketEvidence.runId
    && cliEvidence.runId === socketEvidence.runId
    && cliProof?.kind === 'paired_cli_socket_same_execution'
    && socketProof?.kind === 'paired_cli_socket_same_execution'
    && cliProof.captureId
    && cliProof.captureId === socketProof.captureId,
  );
}

function isBehaviorCountFinding(finding: PromptRunEventEnvelopeDrift): boolean {
  return finding.finding === 'event_label_count_drift'
    || finding.finding === 'run_trace_event_type_count_drift';
}

function scenarioIdentityFindings(
  cliScenario: PromptRunParityScenarioIdentity | undefined,
  socketScenario: PromptRunParityScenarioIdentity | undefined,
): readonly PromptRunEventEnvelopeDrift[] {
  if (!cliScenario || !socketScenario) return [];
  const mismatches = [
    scenarioMismatch('scenarioId', cliScenario.scenarioId, socketScenario.scenarioId),
    scenarioMismatch('providerId', cliScenario.providerId, socketScenario.providerId),
    scenarioMismatch('model', cliScenario.model, socketScenario.model),
    scenarioMismatch('workspacePath', cliScenario.workspacePath, socketScenario.workspacePath),
  ].filter((item): item is string => Boolean(item));
  if (mismatches.length === 0) return [];
  return [{
    finding: 'scenario_identity_mismatch',
    classification: 'out_of_scope',
    owner: 'chat-gateway patch evidence',
    observedEvidence: mismatches.join('; '),
    expectedBehavior: 'CLI and socket parity captures must use the same scenario, provider, model, and workspace before drift can be classified.',
  }];
}

function scenarioMismatch(key: string, cliValue: string | undefined, socketValue: string | undefined): string | undefined {
  if (!cliValue || !socketValue || cliValue === socketValue) return undefined;
  return `${key}: cli=${cliValue}, socket=${socketValue}`;
}

function eventLabelFindings(
  cliEvents: readonly PromptRunEventEnvelopeSnapshot[],
  socketEvents: readonly PromptRunEventEnvelopeSnapshot[],
): readonly PromptRunEventEnvelopeDrift[] {
  const cliCounts = eventCounts(cliEvents);
  const socketCounts = eventCounts(socketEvents);
  const labels = [...new Set([...Object.keys(cliCounts), ...Object.keys(socketCounts)])].sort();
  return labels.flatMap(label => {
    if (cliCounts[label] === socketCounts[label]) return [];
    if (label === 'run_trace_event') {
      return runTraceEventTypeCountFindings(
        cliEvents.filter(event => event.label === label),
        socketEvents.filter(event => event.label === label),
      );
    }
    return [{
      finding: 'event_label_count_drift',
      classification: 'patch_owned_drift',
      owner: 'chat-gateway',
      observedEvidence: `${label}: cli=${cliCounts[label] ?? 0}; socket=${socketCounts[label] ?? 0}`,
      expectedBehavior: 'Socket and CLI captures for the same prompt-run scenario should expose matching event labels after legacy CLI aliases are normalized.',
    }];
  });
}

function runTraceEventTypeCountFindings(
  cliEvents: readonly PromptRunEventEnvelopeSnapshot[],
  socketEvents: readonly PromptRunEventEnvelopeSnapshot[],
): readonly PromptRunEventEnvelopeDrift[] {
  const cliCounts = nestedEventTypeCounts(cliEvents);
  const socketCounts = nestedEventTypeCounts(socketEvents);
  const labels = [...new Set([...Object.keys(cliCounts), ...Object.keys(socketCounts)])].sort();
  const findings = labels
    .filter(label => cliCounts[label] !== socketCounts[label])
    .map(label => ({
      finding: 'run_trace_event_type_count_drift',
      classification: 'patch_owned_drift' as const,
      owner: 'chat-gateway',
      observedEvidence: `run_trace_event.${label}: cli=${cliCounts[label] ?? 0}; socket=${socketCounts[label] ?? 0}`,
      expectedBehavior: 'Socket and CLI captures for the same prompt-run scenario should expose matching run_trace_event type counts without comparing exact trace values.',
    }));
  if (findings.length > 0) return findings;
  return [{
    finding: 'event_label_count_drift',
    classification: 'patch_owned_drift',
    owner: 'chat-gateway',
    observedEvidence: `run_trace_event: cli=${cliEvents.length}; socket=${socketEvents.length}`,
    expectedBehavior: 'Socket and CLI captures for the same prompt-run scenario should expose matching event labels after legacy CLI aliases are normalized.',
  }];
}

function eventEnvelopeShapeFindings(
  cliEvents: readonly PromptRunEventEnvelopeSnapshot[],
  socketEvents: readonly PromptRunEventEnvelopeSnapshot[],
): readonly PromptRunEventEnvelopeDrift[] {
  const findings: PromptRunEventEnvelopeDrift[] = [];
  for (const label of commonLabels(cliEvents, socketEvents)) {
    const cliByLabel = cliEvents.filter(event => event.label === label);
    const socketByLabel = socketEvents.filter(event => event.label === label);
    const count = Math.min(cliByLabel.length, socketByLabel.length);
    for (let index = 0; index < count; index += 1) {
      const cliEvent = cliByLabel[index];
      const socketEvent = socketByLabel[index];
      if (!cliEvent || !socketEvent) continue;
      if (!sameStringArray(cliEvent.payloadKeys, socketEvent.payloadKeys)) {
        findings.push({
          finding: 'payload_envelope_shape_drift',
          classification: 'patch_owned_drift',
          owner: 'chat-gateway',
          observedEvidence: `${label}[${index}]: cliKeys=${cliEvent.payloadKeys.join(',')}; socketKeys=${socketEvent.payloadKeys.join(',')}`,
          expectedBehavior: 'CLI and socket evidence should preserve matching top-level payload envelope keys for the same event label.',
        });
      }
      if (label === 'chat_trace_event' && !sameStringArray(cliEvent.nestedEventKeys, socketEvent.nestedEventKeys)) {
        findings.push({
          finding: 'diagnostic_event_envelope_shape_drift',
          classification: 'patch_owned_drift',
          owner: 'chat-gateway',
          observedEvidence: `${label}[${index}]: cliEventKeys=${cliEvent.nestedEventKeys.join(',')}; socketEventKeys=${socketEvent.nestedEventKeys.join(',')}`,
          expectedBehavior: 'Diagnostic route/runtime material should stay comparable inside chat_trace_event.event without exact AI text comparison.',
        });
      }
    }
  }
  return findings;
}

function publicContractFindings(
  socketEvents: readonly PromptRunEventEnvelopeSnapshot[],
): readonly PromptRunEventEnvelopeDrift[] {
  return socketEvents
    .filter(event => event.publicContractGateRequired)
    .map(event => ({
      finding: 'socket_public_payload_expansion',
      classification: 'public_contract_gate_required',
      owner: 'chat-gateway public contract gate',
      observedEvidence: `${event.label}: topLevelKeys=${event.payloadKeys.join(',')}`,
      expectedBehavior: 'Route/runtime diagnostic material must remain nested under diagnostic envelopes unless a public contract gate accepts top-level socket fields.',
    }));
}

function eventCounts(events: readonly PromptRunEventEnvelopeSnapshot[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const event of events) {
    counts[event.label] = (counts[event.label] ?? 0) + 1;
  }
  return counts;
}

function nestedEventTypeCounts(events: readonly PromptRunEventEnvelopeSnapshot[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const event of events) {
    const label = event.nestedEventType ?? 'unknown';
    counts[label] = (counts[label] ?? 0) + 1;
  }
  return counts;
}

function commonLabels(
  cliEvents: readonly PromptRunEventEnvelopeSnapshot[],
  socketEvents: readonly PromptRunEventEnvelopeSnapshot[],
): readonly string[] {
  const cliLabels = new Set(cliEvents.map(event => event.label));
  return [...new Set(socketEvents.map(event => event.label))]
    .filter(label => cliLabels.has(label))
    .sort();
}

function canonicalEventLabel(label: string): string {
  return EVENT_LABEL_ALIASES[label] ?? label;
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

function sortedKeys(value: Record<string, unknown> | undefined): readonly string[] {
  return value ? Object.keys(value).sort() : [];
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function sameStringArray(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((value, index) => value === right[index]);
}
