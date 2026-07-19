import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  SubmitPrompt,
  SubmitPromptRequest,
} from '../../../application/ports/inbound/prompt-submission-use-case-ports.js';
import {
  CHAT_PROMPT_CLI_USAGE,
  ChatPromptCliUsageError,
  type ChatPromptCliHarnessEvidenceConfig,
  parseChatPromptCliRequest,
} from './chat-prompt-cli-request.js';
import {
  summarizePromptRunEventEnvelopes,
  type PromptRunCapturedEvent,
  type PromptRunDirectDownstreamParityEvidence,
} from './prompt-run-event-envelope-parity.js';
import { TerminalChatClient } from './terminal-chat-client.js';

export interface ChatPromptCliRuntimeIo {
  readonly cwd: string;
  readonly env: NodeJS.ProcessEnv;
  readonly stdin: NodeJS.ReadableStream;
  readonly stdout: NodeJS.WritableStream;
  readonly stderr: NodeJS.WritableStream;
}

export interface ChatPromptCliRunnerInput {
  readonly argv: readonly string[];
  readonly io: ChatPromptCliRuntimeIo;
  readonly submitPrompt: SubmitPrompt;
  readonly directDownstreamParityEvidence?: PromptRunDirectDownstreamParityEvidence;
}

export async function runChatPromptCli(input: ChatPromptCliRunnerInput): Promise<number> {
  try {
    const readsStdin = input.argv.includes('--stdin');
    const stdinText = readsStdin ? await readStdin(input.io.stdin) : undefined;
    const config = parseChatPromptCliRequest({
      argv: input.argv,
      env: input.io.env,
      stdinText,
      cwd: input.io.cwd,
    });

    if (config.helpRequested) {
      input.io.stdout.write(CHAT_PROMPT_CLI_USAGE);
      return 0;
    }

    const emittedEvents: CapturedCliEvent[] = [];
    const client = TerminalChatClient.from({
      outputMode: config.outputMode,
      output: {
        write: line => input.io.stdout.write(line),
      },
      onEmit: event => emittedEvents.push(event),
    });

    try {
      await input.submitPrompt.send(client, config.request);
    } catch (error) {
      if (config.harnessEvidence) {
        await writeChatPromptCliHarnessEvidence({
          config: config.harnessEvidence,
          request: config.request,
          events: emittedEvents,
          executionError: error,
          directDownstreamParityEvidence: input.directDownstreamParityEvidence,
        });
        input.io.stderr.write(`${errorMessage(error)}\n`);
        return 1;
      }
      throw error;
    }
    if (config.harnessEvidence) {
      await writeChatPromptCliHarnessEvidence({
        config: config.harnessEvidence,
        request: config.request,
        events: emittedEvents,
        directDownstreamParityEvidence: input.directDownstreamParityEvidence,
      });
    }
    return 0;
  } catch (error) {
    if (error instanceof ChatPromptCliUsageError) {
      input.io.stderr.write(`${error.message}\n\n${CHAT_PROMPT_CLI_USAGE}`);
      return 2;
    }
    throw error;
  }
}

type CapturedCliEvent = PromptRunCapturedEvent;

interface HarnessEvidenceWriteInput {
  readonly config: ChatPromptCliHarnessEvidenceConfig;
  readonly request: SubmitPromptRequest;
  readonly events: readonly CapturedCliEvent[];
  readonly executionError?: unknown;
  readonly directDownstreamParityEvidence?: PromptRunDirectDownstreamParityEvidence;
}

export type ChatPromptCliHarnessEvidenceWriteInput = HarnessEvidenceWriteInput;

export async function writeChatPromptCliHarnessEvidence(
  input: ChatPromptCliHarnessEvidenceWriteInput,
): Promise<void> {
  const evidence = createHarnessEvidence(input);
  await mkdir(path.dirname(input.config.outputPath), { recursive: true });
  await writeFile(input.config.outputPath, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
}

function createHarnessEvidence(input: HarnessEvidenceWriteInput): Record<string, unknown> {
  const completedAt = new Date().toISOString();
  const eventLabels = input.events.map(event => event.event);
  const defectFindings = [
    ...defectsFromCapturedEvents(input.events),
    ...defectsFromExecutionError(input.executionError),
  ];
  return {
    runId: input.config.runId,
    scenarioId: input.config.scenarioId,
    plan: input.config.plan,
    status: input.executionError ? 'captured_by_chat_gateway_cli_error' : 'captured_by_chat_gateway_cli',
    promptText: input.request.content,
    execution: {
      executionSurface: 'local_cli',
      provider: input.request.providerId,
      model: input.request.model,
      reasoningEffort: input.request.reasoningEffort,
      workspacePath: input.request.workspacePath,
      completedAt,
      finalEventKind: finalEventKind(input.events),
    },
    capturedEvidence: {
      selectedRoute: selectedRoute(input.events),
      runtimeManifestSummary: runtimeManifestSummary(input.events),
      runtimeGrantSourceSummary: runtimeGrantSourceSummary(input.events),
      phaseRequirementTraceSummary: phaseRequirementTraceSummary(input.events),
      a2aReviewerLifecycleTraceSummary: a2aReviewerLifecycleTraceSummary(input.events),
      a2aReviewerWorkerSynthesisTraceSummary: a2aReviewerWorkerSynthesisTraceSummary(input.events),
      runtimePolicyInterruptionSummary: runtimePolicyInterruptionSummary(input.events),
      contextProjectionSummary: contextProjectionSummary(input.events),
      toolAttemptSummary: toolAttemptSummary(input.events),
      eventEnvelopeSummary: summarizePromptRunEventEnvelopes(input.events, 'cli'),
      directDownstreamParityEvidence: input.directDownstreamParityEvidence,
      chatTraceEventLabels: eventLabels,
      runTraceEventCounts: runTraceEventCounts(input.events),
      finalOutputExcerpt: finalOutputExcerpt(input.events),
      missingOrMalformedEvidence: missingEvidence(input.events),
      executionError: executionErrorSummary(input.executionError),
    },
    conversationCheckpoint: conversationCheckpoint(input.events),
    defects: defectFindings,
    notes: [
      'Evidence JSON was generated by chat-gateway CLI event capture.',
      'This file is an input for patch_work_writer.py and does not write patch/work directly.',
    ],
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function executionErrorSummary(error: unknown): Record<string, string> | undefined {
  if (!error) return undefined;
  return {
    name: error instanceof Error ? error.name : 'Error',
    message: errorMessage(error),
  };
}

function finalEventKind(events: readonly CapturedCliEvent[]): string {
  if (events.some(event => event.event === 'chat_reply')) return 'chat_reply';
  if (events.some(event => event.event === 'chat_reply_error' || event.event === 'reply_error')) return 'chat_reply_error';
  if (events.some(event => event.event === 'approval_requested')) return 'approval_requested';
  if (events.some(event => event.event === 'coordination_requested')) return 'coordination_requested';
  if (events.some(event => event.event === 'negotiation_session_started')) return 'negotiation_session_started';
  const last = events[events.length - 1];
  return last?.event ?? 'no_event';
}

function selectedRoute(events: readonly CapturedCliEvent[]): unknown {
  for (const event of events) {
    const value = nestedValue(event.payload, ['routeKind'])
      ?? nestedValue(event.payload, ['route'])
      ?? nestedValue(event.payload, ['routeWorkflowExpectation', 'routeKind'])
      ?? nestedValue(event.payload, ['routeContract', 'routeKind'])
      ?? nestedValue(event.payload, ['event', 'routeKind'])
      ?? nestedValue(event.payload, ['event', 'routeWorkflowExpectation', 'routeKind'])
      ?? nestedValue(event.payload, ['event', 'routeContract', 'routeKind']);
    if (value) return value;
  }
  return undefined;
}

function runtimeManifestSummary(events: readonly CapturedCliEvent[]): unknown {
  for (const event of events) {
    const value = nestedValue(event.payload, ['runtimeManifestSummary'])
      ?? nestedValue(event.payload, ['runtimeManifest'])
      ?? nestedValue(event.payload, ['manifest']);
    if (value) return summarizeRuntimeManifest(value);
  }
  return undefined;
}

function runtimeGrantSourceSummary(events: readonly CapturedCliEvent[]): Record<string, unknown> {
  const manifestSummary = objectValue(runtimeManifestSummary(events));
  if (!manifestSummary) {
    return {
      observed: false,
      selectedAgentBoundaryObserved: false,
      skillLoadCount: 0,
      skillPackageRefCount: 0,
      selectedSkillCount: 0,
      requiredApprovalCount: 0,
      toolGrantPolicyDecision: 'not_selected',
    };
  }
  const artifactAssetSummary = objectValue(manifestSummary['artifactAssetSummary']);
  const assembly = objectValue(manifestSummary['assembly']);
  const skillLoadCount = numberValue(manifestSummary['skillsCount']);
  const skillPackageRefCount = numberValue(artifactAssetSummary?.['skillPackageRefCount']);
  const selectedSkillCount = numberValue(assembly?.['selectedSkillCount']);

  return {
    observed: true,
    boundary: 'selected_agent_skill_refs_to_runtime_skill_loads_to_skill_grant_sources',
    selectedAgentBoundaryObserved: skillLoadCount > 0 || skillPackageRefCount > 0 || selectedSkillCount > 0,
    skillLoadCount,
    skillPackageRefCount,
    skillDescriptorPathCount: numberValue(artifactAssetSummary?.['skillDescriptorPathCount']),
    selectedSkillCount,
    requiredApprovalCount: numberValue(assembly?.['requiredApprovalCount']),
    skillSourceCounts: objectValue(artifactAssetSummary?.['skillSourceCounts']) ?? {},
    toolGrantPolicyDecision: 'not_selected',
  };
}

function runTraceEventCounts(events: readonly CapturedCliEvent[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const event of events) {
    counts[event.event] = (counts[event.event] ?? 0) + 1;
  }
  return counts;
}

function phaseRequirementTraceSummary(events: readonly CapturedCliEvent[]): Record<string, unknown> {
  const phaseItems = events
    .map(event => nestedValue(event.payload, ['event']) ?? event.payload)
    .filter(isPhaseRequirementTraceItem);
  const totals = {
    agentRoleCount: 0,
    artifactBindingCount: 0,
    interruptionCount: 0,
    findingCount: 0,
    validationRefCount: 0,
  };
  const phaseIds = new Set<string>();
  const decisions: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const sourceCounts: Record<string, number> = {};

  for (const item of phaseItems) {
    const detail = objectValue(item['detail']) ?? {};
    addStringCount(decisions, detail['decision']);
    addStringCount(statusCounts, item['status']);
    addStringCount(sourceCounts, detail['source']);
    const phaseId = detail['phaseId'];
    if (typeof phaseId === 'string' && phaseId.trim()) phaseIds.add(phaseId);
    totals.agentRoleCount += numberValue(detail['agentRoleCount']);
    totals.artifactBindingCount += numberValue(detail['artifactBindingCount']);
    totals.interruptionCount += numberValue(detail['interruptionCount']);
    totals.findingCount += numberValue(detail['findingCount']);
    totals.validationRefCount += numberValue(detail['validationRefCount']);
  }

  return {
    observedCount: phaseItems.length,
    phaseIds: [...phaseIds].sort(),
    decisions,
    statusCounts,
    sourceCounts,
    totals,
  };
}

function isPhaseRequirementTraceItem(value: unknown): value is Record<string, unknown> {
  const item = objectValue(value);
  if (!item) return false;
  return item['kind'] === 'phase_requirement' || item['type'] === 'phase_requirement';
}

function a2aReviewerLifecycleTraceSummary(events: readonly CapturedCliEvent[]): Record<string, unknown> {
  const lifecycleItems = events
    .map(event => nestedValue(event.payload, ['event']) ?? event.payload)
    .filter(isA2AReviewerLifecycleTraceItem);
  const decisions: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const modeCounts: Record<string, number> = {};
  const stopReasonCounts: Record<string, number> = {};
  const aggregationRuleCounts: Record<string, number> = {};
  const synthesisOwnerCounts: Record<string, number> = {};
  const rollbackModeCounts: Record<string, number> = {};
  const totals = {
    roleCount: 0,
    evidenceRefCount: 0,
    rejectedReasonCount: 0,
    boundaryConflictCount: 0,
    workerCapTotal: 0,
    maximumReviewRoundTotal: 0,
    unchangedFingerprintLimitTotal: 0,
    unchangedFingerprintCountTotal: 0,
    maximumRevisionCountTotal: 0,
  };

  for (const item of lifecycleItems) {
    const detail = objectValue(item['detail']) ?? {};
    const controls = objectValue(detail['controls']) ?? {};
    const fingerprint = objectValue(detail['fingerprint']) ?? {};
    addStringCount(decisions, detail['decision']);
    addStringCount(statusCounts, item['status']);
    addStringCount(modeCounts, detail['mode']);
    addStringCount(aggregationRuleCounts, controls['aggregationRule']);
    addStringCount(synthesisOwnerCounts, controls['synthesisOwner']);
    addStringCount(rollbackModeCounts, controls['rollbackMode']);
    for (const reason of stringArray(detail['stopReasons'])) {
      addStringCount(stopReasonCounts, reason);
    }
    totals.roleCount += numberValue(detail['roleCount']);
    totals.evidenceRefCount += stringArray(detail['evidenceRefs']).length;
    totals.rejectedReasonCount += stringArray(detail['rejectedReasons']).length;
    totals.boundaryConflictCount += stringArray(detail['boundaryGrantKinds']).length;
    totals.workerCapTotal += numberValue(controls['workerCap']);
    totals.maximumReviewRoundTotal += numberValue(controls['maximumReviewRounds']);
    totals.unchangedFingerprintLimitTotal += numberValue(controls['unchangedFingerprintLimit']);
    totals.unchangedFingerprintCountTotal += numberValue(fingerprint['unchangedCount']);
    totals.maximumRevisionCountTotal += numberValue(controls['maximumRevisionCount']);
  }

  return {
    observedCount: lifecycleItems.length,
    decisions,
    statusCounts,
    modeCounts,
    stopReasonCounts,
    aggregationRuleCounts,
    synthesisOwnerCounts,
    rollbackModeCounts,
    totals,
    runtimeBehaviorDecision: 'not_selected',
    publicPayloadDecision: 'not_selected',
  };
}

function isA2AReviewerLifecycleTraceItem(value: unknown): value is Record<string, unknown> {
  const item = objectValue(value);
  if (!item) return false;
  return item['kind'] === 'a2a_reviewer_lifecycle'
    || item['type'] === 'a2a_reviewer_lifecycle';
}

function a2aReviewerWorkerSynthesisTraceSummary(events: readonly CapturedCliEvent[]): Record<string, unknown> {
  const synthesisItems = events
    .map(event => nestedValue(event.payload, ['event']) ?? event.payload)
    .filter(isA2AReviewerWorkerSynthesisTraceItem);
  const decisions: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const synthesisStateCounts: Record<string, number> = {};
  const stopReasonCounts: Record<string, number> = {};
  const aggregationRuleCounts: Record<string, number> = {};
  const synthesisOwnerCounts: Record<string, number> = {};
  const rollbackModeCounts: Record<string, number> = {};
  const totals = {
    completedWorkerCount: 0,
    acceptedFindingCount: 0,
    disagreementCount: 0,
    unresolvedFindingCount: 0,
    boundaryConflictCount: 0,
    workerBudgetTotal: 0,
    unchangedFingerprintLimitTotal: 0,
  };

  for (const item of synthesisItems) {
    const detail = objectValue(item['detail']) ?? {};
    const controls = objectValue(detail['controls']) ?? {};
    addStringCount(decisions, detail['decision']);
    addStringCount(statusCounts, item['status']);
    addStringCount(synthesisStateCounts, detail['synthesisState']);
    addStringCount(aggregationRuleCounts, controls['aggregationRule']);
    addStringCount(synthesisOwnerCounts, controls['synthesisOwner']);
    addStringCount(rollbackModeCounts, detail['rollbackMode'] ?? controls['rollbackMode']);
    for (const reason of stringArray(detail['stopReasons'])) {
      addStringCount(stopReasonCounts, reason);
    }
    totals.completedWorkerCount += numberValue(detail['completedWorkerCount']);
    totals.acceptedFindingCount += numberValue(detail['acceptedFindingCount']);
    totals.disagreementCount += numberValue(detail['disagreementCount']);
    totals.unresolvedFindingCount += numberValue(detail['unresolvedFindingCount']);
    totals.boundaryConflictCount += stringArray(detail['boundaryGrantKinds']).length;
    totals.workerBudgetTotal += numberValue(controls['workerBudget']);
    totals.unchangedFingerprintLimitTotal += numberValue(controls['unchangedFingerprintLimit']);
  }

  return {
    observedCount: synthesisItems.length,
    decisions,
    statusCounts,
    synthesisStateCounts,
    stopReasonCounts,
    aggregationRuleCounts,
    synthesisOwnerCounts,
    rollbackModeCounts,
    totals,
    runtimeBehaviorDecision: 'not_selected',
    publicPayloadDecision: 'not_selected',
  };
}

function isA2AReviewerWorkerSynthesisTraceItem(value: unknown): value is Record<string, unknown> {
  const item = objectValue(value);
  if (!item) return false;
  return item['kind'] === 'a2a_reviewer_worker_synthesis'
    || item['type'] === 'a2a_reviewer_worker_synthesis';
}

function runtimePolicyInterruptionSummary(events: readonly CapturedCliEvent[]): Record<string, unknown> {
  const projections = events.flatMap(interruptionProjectionsFromEvent);
  const policies = events.flatMap(collaborationPolicySnapshotsFromEvent);
  const projectionStatusCounts: Record<string, number> = {};
  const interruptionKindCounts: Record<string, number> = {};
  const ownerCounts: Record<string, number> = {};
  const rejectedReasonCounts: Record<string, number> = {};
  let interruptionCount = 0;
  let agentRuntimeInterruptionCount = 0;
  let evidenceRefCount = 0;
  let resumeRefCount = 0;

  for (const projection of projections) {
    addStringCount(projectionStatusCounts, projection['status']);
    const interruptions = Array.isArray(projection['interruptions'])
      ? projection['interruptions']
      : [];
    interruptionCount += interruptions.length;
    for (const interruption of interruptions) {
      const item = objectValue(interruption);
      if (!item) continue;
      addStringCount(interruptionKindCounts, item['kind']);
      addStringCount(ownerCounts, item['owner']);
      if (item['owner'] === 'agent_runtime') agentRuntimeInterruptionCount += 1;
      const evidenceRefs = stringArray(item['evidenceRefs']);
      evidenceRefCount += evidenceRefs.length;
      resumeRefCount += stringArray(item['resumeRefs']).length;
      for (const ref of evidenceRefs) {
        if (ref.startsWith('rejected:')) {
          addStringCount(rejectedReasonCounts, ref.slice('rejected:'.length));
        }
      }
    }
  }

  return {
    interruptionProjectionCount: projections.length,
    projectionStatusCounts,
    interruptionCount,
    agentRuntimeInterruptionCount,
    interruptionKindCounts,
    ownerCounts,
    evidenceRefCount,
    resumeRefCount,
    collaborationPolicySnapshotSummary: collaborationPolicySnapshotSummary(policies),
    rejectedReasonCounts,
  };
}

function interruptionProjectionsFromEvent(event: CapturedCliEvent): Record<string, unknown>[] {
  return candidateObjects(event)
    .flatMap(candidate => [
      candidate['interruptionProjection'],
      candidate['promptRunInterruptionProjection'],
      candidate,
    ])
    .map(objectValue)
    .filter((candidate): candidate is Record<string, unknown> => {
      if (!candidate) return false;
      return candidate['source'] === 'gateway_internal_projection'
        && Array.isArray(candidate['interruptions']);
    });
}

function collaborationPolicySnapshotsFromEvent(event: CapturedCliEvent): Record<string, unknown>[] {
  return candidateObjects(event)
    .flatMap(candidate => [
      candidate['collaborationPolicySnapshot'],
      candidate['runtimeCollaborationPolicySnapshot'],
      candidate['agentRuntimeCollaborationPolicySnapshot'],
      candidate,
    ])
    .map(objectValue)
    .filter((candidate): candidate is Record<string, unknown> => {
      if (!candidate) return false;
      return candidate['source'] === 'report_only'
        && typeof candidate['a2aEligibility'] === 'string'
        && typeof candidate['selectedMode'] === 'string';
    });
}

function candidateObjects(event: CapturedCliEvent): Record<string, unknown>[] {
  return [
    objectValue(event.payload),
    objectValue(nestedValue(event.payload, ['event'])),
  ].filter((candidate): candidate is Record<string, unknown> => Boolean(candidate));
}

function collaborationPolicySnapshotSummary(
  policies: readonly Record<string, unknown>[],
): Record<string, unknown> {
  const requestedModeCounts: Record<string, number> = {};
  const selectedModeCounts: Record<string, number> = {};
  const a2aEligibilityCounts: Record<string, number> = {};
  const rejectedReasonCounts: Record<string, number> = {};
  const totals = {
    contractCount: 0,
    riskControlCount: 0,
    rejectedReasonCount: 0,
    findingCount: 0,
  };

  for (const policy of policies) {
    addStringCount(requestedModeCounts, policy['requestedMode']);
    addStringCount(selectedModeCounts, policy['selectedMode']);
    addStringCount(a2aEligibilityCounts, policy['a2aEligibility']);
    for (const reason of stringArray(policy['rejectedReasons'])) {
      addStringCount(rejectedReasonCounts, reason);
    }
    totals.contractCount += numberValue(policy['contractCount']);
    totals.riskControlCount += numberValue(policy['riskControlCount']);
    totals.rejectedReasonCount += numberValue(policy['rejectedReasonCount']);
    totals.findingCount += numberValue(policy['findingCount']);
  }

  return {
    observedCount: policies.length,
    requestedModeCounts,
    selectedModeCounts,
    a2aEligibilityCounts,
    rejectedReasonCounts,
    totals,
  };
}

function toolAttemptSummary(events: readonly CapturedCliEvent[]): Record<string, number> {
  const summary = {
    terminalAttemptCount: 0,
    blockedTerminalAttemptCount: 0,
    disabledPolicyBlockCount: 0,
  };
  for (const event of events) {
    const traceType = nestedValue(event.payload, ['type'])
      ?? nestedValue(event.payload, ['event', 'type']);
    if (traceType !== 'terminal') continue;
    summary.terminalAttemptCount += 1;
    const status = nestedValue(event.payload, ['status'])
      ?? nestedValue(event.payload, ['event', 'status']);
    const policy = nestedValue(event.payload, ['policy'])
      ?? nestedValue(event.payload, ['event', 'policy']);
    if (status === 'blocked') summary.blockedTerminalAttemptCount += 1;
    if (policy === 'disabled') summary.disabledPolicyBlockCount += 1;
  }
  return summary;
}

function contextProjectionSummary(events: readonly CapturedCliEvent[]): Record<string, unknown> {
  const routeExecutionExpectation = firstObject(events, 'routeExecutionExpectation');
  const routeMissingContextKinds = stringArray(routeExecutionExpectation?.['missingContextKinds']);
  const runtimeSummary = runtimeManifestSummary(events);
  const runtimeLoadedContextKinds = stringArray(nestedValue(runtimeSummary, ['loadedContextKinds']));
  const contextInspectionStatus = contextInspectionStatusFromEvents(events);
  const resolvedMissingContextKinds = routeMissingContextKinds.filter(kind =>
    runtimeContextSatisfiesMissingKind(kind, runtimeLoadedContextKinds),
  );
  const unresolvedMissingContextKinds = routeMissingContextKinds.filter(kind =>
    !resolvedMissingContextKinds.includes(kind),
  );

  return {
    routeMissingContextKinds,
    runtimeLoadedContextKinds,
    contextInspectionStatus,
    resolvedMissingContextKinds,
    unresolvedMissingContextKinds,
    fit: contextProjectionFit({
      routeMissingContextKinds,
      runtimeLoadedContextKinds,
      resolvedMissingContextKinds,
      unresolvedMissingContextKinds,
      contextInspectionStatus,
    }),
  };
}

function contextProjectionComparison(summary: Record<string, unknown>): readonly Record<string, string>[] {
  const missingKinds = stringArray(summary['routeMissingContextKinds']);
  if (missingKinds.length === 0) return [];
  return [{
    boundary: 'conversation route expectation -> runtime context readiness',
    expected: 'missing route context is preserved as unresolved or reconciled by runtime context evidence',
    observed: `routeMissingContextKinds=${formatEvidenceValue(summary['routeMissingContextKinds'])}; runtimeLoadedContextKinds=${formatEvidenceValue(summary['runtimeLoadedContextKinds'])}; contextInspectionStatus=${formatEvidenceValue(summary['contextInspectionStatus'])}`,
    fit: String(summary['fit'] ?? 'unknown_context_projection_fit'),
  }];
}

function contextProjectionFit(input: {
  readonly routeMissingContextKinds: readonly string[];
  readonly runtimeLoadedContextKinds: readonly string[];
  readonly resolvedMissingContextKinds: readonly string[];
  readonly unresolvedMissingContextKinds: readonly string[];
  readonly contextInspectionStatus: string | undefined;
}): string {
  if (input.routeMissingContextKinds.length === 0) return 'no_route_missing_context';
  if (input.unresolvedMissingContextKinds.length === 0) return 'reconciled_by_runtime_context';
  if (input.resolvedMissingContextKinds.length > 0) return 'partially_reconciled_by_runtime_context';
  if (input.runtimeLoadedContextKinds.length > 0 || input.contextInspectionStatus) {
    return 'route_missing_context_unresolved';
  }
  return 'runtime_context_projection_missing';
}

function contextInspectionStatusFromEvents(events: readonly CapturedCliEvent[]): string | undefined {
  for (const event of events) {
    const type = nestedValue(event.payload, ['event', 'type']) ?? nestedValue(event.payload, ['type']);
    if (type !== 'context_inspection') continue;
    const status = nestedValue(event.payload, ['event', 'status'])
      ?? nestedValue(event.payload, ['status'])
      ?? nestedValue(event.payload, ['event', 'result'])
      ?? nestedValue(event.payload, ['result']);
    return typeof status === 'string' ? status : 'observed';
  }
  return undefined;
}

function runtimeContextSatisfiesMissingKind(
  missingKind: string,
  runtimeLoadedContextKinds: readonly string[],
): boolean {
  if (runtimeLoadedContextKinds.includes(missingKind)) return true;
  if (missingKind === 'workspace_path') {
    return runtimeLoadedContextKinds.some(kind =>
      kind === 'workspace_root' || kind === 'workspace_directory' || kind === 'workspace_file',
    );
  }
  return false;
}

function finalOutputExcerpt(events: readonly CapturedCliEvent[]): string | undefined {
  const finalText = lastPayloadText(events, 'content')
    ?? lastNestedText(events, ['run', 'finalAnswer'])
    ?? lastNestedText(events, ['output', 'content']);
  if (finalText) return truncateExcerpt(finalText);

  const text = events
    .filter(event => event.event !== 'chat_reply')
    .map(event => payloadText(event.payload, 'delta') ?? '')
    .join('')
    .trim();
  if (!text) return undefined;
  return truncateExcerpt(text);
}

function missingEvidence(events: readonly CapturedCliEvent[]): string | undefined {
  if (events.length === 0) return 'no_cli_events_captured';
  if (!selectedRoute(events)) return 'selected_route_not_emitted';
  return undefined;
}

function conversationCheckpoint(events: readonly CapturedCliEvent[]): Record<string, unknown> {
  const routeExpectation = firstObject(events, 'routeWorkflowExpectation');
  const routeContract = firstObject(events, 'routeContract');
  const routeExecutionExpectation = firstObject(events, 'routeExecutionExpectation');
  const contextProjection = contextProjectionSummary(events);
  const route = routeExpectation?.['routeKind'] ?? routeContract?.['routeKind'] ?? selectedRoute(events);
  const authority = routeContract?.['actionAuthority']
    ?? routeContract?.['finalAuthority']
    ?? authorityFromExecutionExpectation(routeExecutionExpectation);
  return {
    routeKind: route,
    topology: routeExpectation?.['topology'] ?? routeContract?.['topology'],
    actionAuthority: routeContract?.['actionAuthority'] ?? authority,
    finalAuthority: routeContract?.['finalAuthority'] ?? authority,
    approvalRequired: nestedValue(routeContract, ['approvalPolicy', 'required'])
      ?? routeExecutionExpectation?.['approvalRequired'],
    workspaceEdit: routeExecutionExpectation?.['workspaceEdit'],
    webSearch: routeExecutionExpectation?.['webSearch'],
    localTools: routeExecutionExpectation?.['localTools'],
    canExecuteWithoutHumanDecision: routeExecutionExpectation?.['canExecuteWithoutHumanDecision'],
    missingContextKinds: routeExecutionExpectation?.['missingContextKinds'],
    coordinationRequired: routeExpectation?.['coordinationRequired'],
    coordinationKinds: routeExpectation?.['coordinationKinds'],
    structuredJudgementUsed: firstTruthy(events, 'structuredJudgementUsed'),
    deterministicFallbackEligible: firstTruthy(events, 'deterministicFallbackEligible'),
    continuationSignal: firstTruthy(events, 'continuationSignal'),
    unexpectedGateSignals: [],
    fitFindings: route ? [] : [{
      finding: 'selected_route_not_emitted',
      evidence: `Captured events: ${events.map(event => event.event).join(', ')}`,
      owner: 'chat-gateway / conversation',
      severity: 'medium',
      nextAction: 'Expose route contract or selected route in CLI/socket evidence before patch decision.',
    }],
    projectionComparison: route ? contextProjectionComparison(contextProjection) : [{
      boundary: 'conversation -> chat-gateway CLI evidence',
      expected: 'route contract or selected route is visible in captured evidence',
      observed: 'selected route missing from captured CLI event stream',
      fit: 'missing_evidence',
    }],
  };
}

function authorityFromExecutionExpectation(
  routeExecutionExpectation: Record<string, unknown> | undefined,
): string | undefined {
  if (!routeExecutionExpectation) return undefined;
  if (routeExecutionExpectation['workspaceEdit'] === 'enabled') return 'write_granted';
  if (routeExecutionExpectation['workspaceEdit'] === 'approval_required') return 'write_after_approval';
  if (routeExecutionExpectation['approvalRequired'] === true) return 'configuration_after_approval';
  return 'read_only';
}

function defectsFromCapturedEvents(events: readonly CapturedCliEvent[]): readonly Record<string, string>[] {
  if (events.length === 0) {
    return [{
      finding: 'no_cli_events_captured',
      observedEvidence: 'CLI execution produced no captured events.',
      expectedBehavior: 'Prompt execution should emit at least start, trace, and completion or error events.',
      owner: 'chat-gateway',
      patchKind: 'publication',
      stopCondition: '',
      validation: 'npm --prefix apps/components/chat-gateway test -- chat-prompt-cli-runner.test.ts',
    }];
  }
  const defects: Record<string, string>[] = [];
  const errorEvent = lastErrorEvent(events);
  if (errorEvent) {
    defects.push({
      finding: 'chat_reply_error',
      observedEvidence: `CLI final event indicated prompt execution failure; ${errorPayloadSummary(errorEvent.payload)}`,
      expectedBehavior: 'Prompt execution should either complete with chat_reply or preserve runtime/model connection failure as patch evidence.',
      owner: 'chat-gateway / agent-runtime',
      patchKind: 'runtime_execution_failure',
      stopCondition: 'Stop scenario acceptance until provider/model connection failure is resolved or explicitly classified as environment unavailable.',
      validation: 'npm --prefix apps/components/chat-gateway test -- chat-prompt-cli-runner.test.ts',
    });
  }
  if (!selectedRoute(events)) {
    defects.push({
      finding: 'selected_route_not_emitted',
      observedEvidence: `Captured event labels did not include route contract or selected route evidence: ${events.map(event => event.event).join(', ')}`,
      expectedBehavior: 'CLI/socket evidence should expose the conversation route contract or selected route before patch selection.',
      owner: 'chat-gateway / conversation',
      patchKind: 'projection',
      stopCondition: 'Stop before patching if route evidence exists internally but would require a public socket contract change to expose.',
      validation: 'npm --prefix apps/components/chat-gateway test -- chat-prompt-cli-runner.test.ts prompt-run-opening-readiness.test.ts',
    });
  }
  return defects;
}

function defectsFromExecutionError(error: unknown): readonly Record<string, string>[] {
  if (!error) return [];
  return [{
    finding: 'cli_execution_error',
    observedEvidence: `CLI execution threw before successful completion; ${errorMessage(error)}`,
    expectedBehavior: 'Harness evidence capture should preserve provider, model, team-service, or runtime preparation failures as side-channel evidence.',
    owner: 'chat-gateway / agent-runtime',
    patchKind: 'runtime_execution_failure',
    stopCondition: 'Stop scenario acceptance until the thrown execution failure is resolved or explicitly classified as environment unavailable.',
    validation: 'npm --prefix apps/components/chat-gateway test -- chat-prompt-cli-runner.test.ts',
  }];
}

function lastErrorEvent(events: readonly CapturedCliEvent[]): CapturedCliEvent | undefined {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event?.event === 'chat_reply_error' || event?.event === 'reply_error') return event;
  }
  return undefined;
}

function errorPayloadSummary(payload: unknown): string {
  const message = payloadText(payload, 'message')
    ?? payloadText(payload, 'error')
    ?? nestedText(payload, ['error', 'message'])
    ?? nestedText(payload, ['event', 'message']);
  if (message) return `message: ${truncateExcerpt(message)}`;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return 'payload had no structured message';
  const keys = Object.keys(payload).slice(0, 8);
  return `payload keys: ${keys.length > 0 ? keys.join(', ') : 'none'}`;
}

function firstObject(events: readonly CapturedCliEvent[], key: string): Record<string, unknown> | undefined {
  for (const event of events) {
    const value = nestedValue(event.payload, [key])
      ?? nestedValue(event.payload, ['event', key]);
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
  }
  return undefined;
}

function firstTruthy(events: readonly CapturedCliEvent[], key: string): unknown {
  for (const event of events) {
    const value = nestedValue(event.payload, [key]);
    if (value) return value;
  }
  return undefined;
}

function nestedValue(value: unknown, pathSegments: readonly string[]): unknown {
  let current = value;
  for (const segment of pathSegments) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function nestedText(value: unknown, pathSegments: readonly string[]): string | undefined {
  const nested = nestedValue(value, pathSegments);
  return typeof nested === 'string' && nested.trim() ? nested.trim() : undefined;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function formatEvidenceValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function payloadText(payload: unknown, key: string): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : undefined;
}

function summarizeRuntimeManifest(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const manifest = value as Record<string, unknown>;
  const loadedContext = Array.isArray(manifest['loadedContext'])
    ? manifest['loadedContext'] as readonly unknown[]
    : [];
  const assembly = manifest['assembly'] && typeof manifest['assembly'] === 'object'
    ? manifest['assembly'] as Record<string, unknown>
    : {};
  const skills = Array.isArray(manifest['skills']) ? manifest['skills'] as readonly unknown[] : [];
  const mcps = Array.isArray(manifest['mcps']) ? manifest['mcps'] as readonly unknown[] : [];
  const assistantHooks = Array.isArray(manifest['assistantHooks'])
    ? manifest['assistantHooks'] as readonly unknown[]
    : [];
  return {
    id: manifest['id'],
    runId: manifest['runId'],
    providerId: manifest['providerId'],
    model: manifest['model'],
    workspacePath: manifest['workspacePath'],
    toolPolicy: summarizeToolPolicy(manifest['toolPolicy']),
    skillsCount: skills.length,
    mcpsCount: mcps.length,
    assistantHooksCount: assistantHooks.length,
    initScriptsCount: arrayLength(manifest['initScripts']),
    artifactPolicySummary: summarizeArtifactPolicies(manifest['artifactPolicies']),
    artifactAssetSummary: summarizeArtifactAssets({
      skills,
      mcps,
      assistantHooks,
      initScripts: manifest['initScripts'],
    }),
    loadedContextCount: loadedContext.length,
    loadedContextKinds: loadedContext
      .map(item => (item && typeof item === 'object' ? (item as Record<string, unknown>)['kind'] : undefined))
      .filter((item): item is string => typeof item === 'string'),
    assembly: {
      artifactSource: assembly['artifactSource'],
      selectedSkillCount: arrayLength(assembly['selectedSkillNames']),
      selectedMcpCount: arrayLength(assembly['selectedMcpNames']),
      selectedAssistantHookCount: arrayLength(assembly['selectedAssistantHookNames']),
      selectedRuntimePolicyHookCount: arrayLength(assembly['selectedRuntimePolicyHookNames']),
      blockedToolCapabilityCount: arrayLength(assembly['blockedToolCapabilities']),
      requiredApprovalCount: arrayLength(assembly['requiredApprovals']),
    },
  };
}

function summarizeArtifactPolicies(value: unknown): unknown {
  const policies = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
  if (!policies) return undefined;
  return {
    source: policies['source'],
    contextPolicyKeys: stringArray(policies['contextPolicyKeys']),
    toolPolicyKeys: stringArray(policies['toolPolicyKeys']),
    handoffPolicyKeys: stringArray(policies['handoffPolicyKeys']),
  };
}

function summarizeArtifactAssets(input: {
  readonly skills: readonly unknown[];
  readonly mcps: readonly unknown[];
  readonly assistantHooks: readonly unknown[];
  readonly initScripts: unknown;
}): Record<string, unknown> {
  return {
    skillSourceCounts: sourceCounts(input.skills),
    assistantHookSourceCounts: sourceCounts(input.assistantHooks),
    skillPackageRefCount: countObjectItemsWithString(input.skills, 'packageRef'),
    skillDescriptorPathCount: countObjectItemsWithString(input.skills, 'descriptorPath'),
    mcpCapabilitySnapshotCount: input.mcps.filter(item => objectValue(item)?.['capabilitySnapshot']).length,
    assistantHookTriggerCount: countObjectItemsWithString(input.assistantHooks, 'trigger'),
    assistantHookPathCount: countObjectItemsWithString(input.assistantHooks, 'path'),
    initScriptsCount: arrayLength(input.initScripts),
  };
}

function sourceCounts(items: readonly unknown[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const source = objectValue(item)?.['source'];
    if (typeof source !== 'string') continue;
    counts[source] = (counts[source] ?? 0) + 1;
  }
  return counts;
}

function countObjectItemsWithString(items: readonly unknown[], key: string): number {
  return items.filter(item => {
    const value = objectValue(item)?.[key];
    return typeof value === 'string' && value.trim().length > 0;
  }).length;
}

function addStringCount(counts: Record<string, number>, value: unknown): void {
  if (typeof value !== 'string' || !value.trim()) return;
  counts[value] = (counts[value] ?? 0) + 1;
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function summarizeToolPolicy(value: unknown): unknown {
  const policy = typeof value === 'string' ? parseJsonObject(value) : value;
  if (!policy || typeof policy !== 'object' || Array.isArray(policy)) return undefined;
  const record = policy as Record<string, unknown>;
  return {
    executionProfile: record['executionProfile'],
    webSearch: record['webSearch'],
    browserFetch: record['browserFetch'],
    fileRead: record['fileRead'],
    shellCommand: record['shellCommand'],
    workspaceEdit: record['workspaceEdit'],
    providerNativeTools: record['providerNativeTools'],
    approvedRootCount: arrayLength(record['approvedRoots']),
  };
}

function parseJsonObject(value: string): unknown {
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function objectValue(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

function arrayLength(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

function lastPayloadText(events: readonly CapturedCliEvent[], key: string): string | undefined {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const text = payloadText(events[index]?.payload, key);
    if (text) return text.trim();
  }
  return undefined;
}

function lastNestedText(events: readonly CapturedCliEvent[], pathSegments: readonly string[]): string | undefined {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const value = nestedValue(events[index]?.payload, pathSegments);
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function truncateExcerpt(text: string): string {
  const trimmed = text.trim();
  return trimmed.length > 600 ? `${trimmed.slice(0, 600)}...` : trimmed;
}

function readStdin(stdin: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve, reject) => {
    let content = '';
    stdin.setEncoding('utf8');
    stdin.on('data', chunk => {
      content += chunk;
    });
    stdin.on('end', () => resolve(content));
    stdin.on('error', reject);
    stdin.resume();
  });
}
