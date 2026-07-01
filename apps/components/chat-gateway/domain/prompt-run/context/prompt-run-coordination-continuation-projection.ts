import type {
  PromptRunContextEvidenceInspectionCoordination,
  PromptRunContextEvidenceInspectionInput,
  PromptRunContextEvidenceInspectionNegotiationSession,
  PromptRunContextEvidenceInspectionOrchestratorRun,
  PromptRunContextEvidenceInspectionTrace,
  PromptRunCoordinationContinuationProjection,
} from './prompt-run-context-evidence-inspection-types.js';

function lastResponseSummary(coordination: PromptRunContextEvidenceInspectionCoordination): string | undefined {
  const response = coordination.responses.at(-1);
  if (!response) return undefined;
  const value = response.response;
  if (value && typeof value === 'object') {
    const maybe = value as { direction?: unknown; note?: unknown; answers?: unknown };
    if (typeof maybe.direction === 'string') return maybe.direction;
    if (typeof maybe.note === 'string') return maybe.note;
    if (maybe.answers) return JSON.stringify(maybe.answers);
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
}

export type PromptRunFinalAnswerContextNeedStep =
  | {
      readonly kind: 'context_needed';
      readonly reason: 'final_answer_requests_context';
    }
  | {
      readonly kind: 'context_not_needed';
      readonly reason: 'missing_final_answer' | 'final_answer_does_not_request_context';
    };

export function finalAnswerContextNeedStep(
  run: PromptRunContextEvidenceInspectionOrchestratorRun | undefined,
): PromptRunFinalAnswerContextNeedStep {
  if (!run?.finalAnswer) {
    return {
      kind: 'context_not_needed',
      reason: 'missing_final_answer',
    };
  }
  return /필수 컨텍스트가 부족|추가 컨텍스트가 필요|context.*부족|missing context/i.test(run.finalAnswer)
    ? {
        kind: 'context_needed',
        reason: 'final_answer_requests_context',
      }
    : {
        kind: 'context_not_needed',
        reason: 'final_answer_does_not_request_context',
      };
}

function isPromptRunContextEvidenceInspectionOrchestratorRun(
  value: unknown,
): value is PromptRunContextEvidenceInspectionOrchestratorRun {
  return Boolean(
    value &&
    typeof value === 'object' &&
    'id' in value &&
    !('orchestratorRunId' in value)
  );
}

function continuationStatusFor(input: {
  session?: PromptRunContextEvidenceInspectionNegotiationSession;
  coordination: PromptRunContextEvidenceInspectionCoordination;
  orchestrator?: PromptRunContextEvidenceInspectionOrchestratorRun;
  traces: readonly PromptRunContextEvidenceInspectionTrace[];
}): PromptRunCoordinationContinuationProjection['continuationStatus'] {
  const responseCount = input.coordination.responses.length;
  if (responseCount === 0 && input.coordination.status === 'open') return 'not_started';
  const hasContinuationTrace = input.traces.some(trace => (
    (trace.type === 'continuation_loaded' || trace.type === 'handoff_reload_loaded')
    && trace.ts >= input.coordination.updatedAt
  ));
  if (hasContinuationTrace) return input.orchestrator?.status === 'completed' ? 'completed' : 'continued';
  if (
    input.orchestrator?.status === 'completed' &&
    finalAnswerContextNeedStep(input.orchestrator).kind === 'context_needed'
  ) return 'failed';
  if (input.coordination.status === 'resolved' && input.coordination.recommendedAction === 'request_context') return 'failed';
  if (input.coordination.status === 'resolved') return input.orchestrator?.status === 'completed' ? 'completed' : 'queued';
  if (responseCount > 0) return 'queued';
  return 'not_started';
}

export function mergeCoordinations(
  snapshot: PromptRunContextEvidenceInspectionInput,
): readonly PromptRunContextEvidenceInspectionCoordination[] {
  const byId = new Map<string, PromptRunContextEvidenceInspectionCoordination>();
  for (const coordination of [
    ...snapshot.activeCoordinations,
    ...snapshot.recentResolvedCoordinations,
  ]) {
    byId.set(coordination.id, coordination);
  }
  return [...byId.values()];
}

export function coordinationContinuations(input: {
  snapshot: PromptRunContextEvidenceInspectionInput;
  traces: readonly PromptRunContextEvidenceInspectionTrace[];
}): readonly PromptRunCoordinationContinuationProjection[] {
  const sessions = new Map([
    ...input.snapshot.activeNegotiationSessions,
    ...input.snapshot.recentResolvedNegotiationSessions,
  ].map(session => [session.id, session]));
  const orchestrators = new Map([
    ...input.snapshot.activeOrchestratorRuns,
    ...input.snapshot.recentCompletedOrchestratorRuns,
    ...input.snapshot.recentFailedRuns.filter(isPromptRunContextEvidenceInspectionOrchestratorRun),
  ].map(run => [run.id, run]));
  return mergeCoordinations(input.snapshot).map(coordination => {
    const session = sessions.get(coordination.id);
    const orchestrator = orchestrators.get(coordination.orchestratorRunId);
    const status = continuationStatusFor({
      session,
      coordination,
      orchestrator,
      traces: input.traces,
    });
    return {
      id: coordination.id,
      kind: coordination.kind,
      status: coordination.status,
      recommendedAction: coordination.recommendedAction,
      proposalCount: coordination.proposals.length,
      responseCount: coordination.responses.length,
      lastResponseSummary: lastResponseSummary(coordination),
      continuationStatus: status,
      unresolvedReason: status === 'failed'
        ? 'Coordination response did not produce a continuation trace for the original run.'
        : undefined,
    };
  });
}
