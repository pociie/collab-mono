import type {
  ContinuationSignal,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  HandoffContextRef,
  SessionContinuationState,
} from '../runtime/prompt-run-runtime-snapshots.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface PromptRunContinuationSignalSummary {
  readonly present: boolean;
  readonly phrases: readonly string[];
  readonly scopeHint: ContinuationSignal['scopeHint'];
  readonly confidence: number;
  readonly shouldRequireStateMatch: boolean;
}

export interface PromptRunContinuationStateSummary {
  readonly id: string;
  readonly status: SessionContinuationState['status'];
  readonly title: string;
  readonly summary: string;
  readonly reusableRefCount: number;
  readonly staleRefCount: number;
  readonly blockerCount: number;
  readonly nextActionCount: number;
}

export interface PromptRunContinuationContextRef {
  readonly kind: string;
  readonly label?: string;
  readonly name?: string;
  readonly path?: string;
}

export interface PromptRunContinuationRecallHit {
  readonly kind: string;
  readonly refId: string;
  readonly source: string;
  readonly excerpt: string;
  readonly createdAt: number;
}

export interface PromptRunContinuationRouteContext {
  readonly id: string;
  readonly routeKind: string;
  readonly topology: string;
  readonly evidenceRefs: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly optionalContextKinds: readonly string[];
}

export type PromptRunContinuationStateStep =
  | {
      readonly kind: 'present';
      readonly state: SessionContinuationState;
    }
  | {
      readonly kind: 'absent';
    };

export interface PromptRunContinuationLoadedTraceInput {
  readonly runId: string;
  readonly runKind: PromptRunTraceIntent['runKind'];
  readonly signal: ContinuationSignal;
  readonly state: SessionContinuationState;
  readonly routeContractId: string;
}

export class PromptRunContinuationStateProjection {
  static signalSummary(signal: ContinuationSignal): PromptRunContinuationSignalSummary {
    return {
      present: signal.present,
      phrases: signal.phrases,
      scopeHint: signal.scopeHint,
      confidence: signal.confidence,
      shouldRequireStateMatch: signal.shouldRequireStateMatch,
    };
  }

  static stateSummary(
    state: SessionContinuationState | undefined,
  ): PromptRunContinuationStateSummary | undefined {
    if (!state) return undefined;
    return {
      id: state.id,
      status: state.status,
      title: state.title,
      summary: state.summary,
      reusableRefCount: state.reusableContextRefs.length,
      staleRefCount: state.staleContextRefs.length,
      blockerCount: state.blockers.length,
      nextActionCount: state.nextActions.length,
    };
  }

  static loadedTrace(input: PromptRunContinuationLoadedTraceInput): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: input.runKind,
      type: 'context_assembly',
      status: input.state.blockers.length > 0 ? 'running' : 'success',
      summary: `continuation ${input.state.status} · reusable ${input.state.reusableContextRefs.length} · stale ${input.state.staleContextRefs.length}`,
      detail: {
        kind: 'continuation_loaded',
        continuationSignal: this.signalSummary(input.signal),
        continuationState: this.stateSummary(input.state),
        routeContractId: input.routeContractId,
      },
    };
  }

  static stateStep(input: {
    readonly signal: ContinuationSignal;
    readonly requestRef: {
      readonly id: string;
      readonly label: string;
    };
    readonly content: string;
    readonly routeContext: PromptRunContinuationRouteContext;
    readonly contextRefs?: readonly PromptRunContinuationContextRef[];
    readonly recallHits?: readonly PromptRunContinuationRecallHit[];
    readonly now?: Date;
  }): PromptRunContinuationStateStep {
    if (!input.signal.present) return { kind: 'absent' };
    const now = input.now ?? new Date();
    const nowIso = now.toISOString();
    const reusableContextRefs = [
      ...(input.contextRefs ?? []).map(contextRefToHandoffRef),
      ...(input.recallHits ?? []).map(hit => recallHitToHandoffRef(hit, now.getTime())),
    ];
    const hasRecall = reusableContextRefs.length > 0;
    const state: SessionContinuationState = {
      id: `continuation-${input.requestRef.id}`,
      requestRefId: input.requestRef.id,
      status: hasRecall ? 'active' : 'paused',
      title: `${input.requestRef.label} continuation`,
      summary: hasRecall
        ? `Continuation signal(${input.signal.scopeHint})에 맞춰 이전 context ${reusableContextRefs.length}개를 후보로 연결했습니다.`
        : `Continuation signal(${input.signal.scopeHint})은 감지됐지만 일치하는 이전 session recall이 없습니다.`,
      changedFiles: (input.contextRefs ?? [])
        .filter(ref => ref.kind === 'workspace_file' && contextRefPath(ref))
        .map(ref => ({
          path: contextRefPath(ref) ?? '',
          reason: '현재 요청에 포함된 workspace file context입니다.',
      })),
      decisions: [{
        id: `decision-${input.routeContext.id}`,
        summary: `route=${input.routeContext.routeKind}, topology=${input.routeContext.topology}`,
        evidenceRefs: input.routeContext.evidenceRefs,
        madeAt: nowIso,
      }],
      rejectedApproaches: [],
      blockers: hasRecall ? [] : [{
        kind: 'missing_context',
        summary: '이전 작업 상태를 찾지 못했습니다.',
        requiredAction: '관련 run, handoff, 파일, 또는 session context를 @로 첨부해 주세요.',
      }],
      nextActions: [{
        summary: input.content,
        requiredContextKinds: [
          ...input.routeContext.requiredContextKinds,
          ...input.routeContext.optionalContextKinds.filter(kind => kind === 'session_continuation'),
        ],
      }],
      reusableContextRefs,
      staleContextRefs: reusableContextRefs.filter(ref => ref.freshness === 'possibly_stale'),
      lastRouteContractId: input.routeContext.id,
      lastHandoffPackageIds: [],
      revision: initialHandoffRevisionAt(nowIso),
      updatedAt: nowIso,
    };
    return {
      kind: 'present',
      state,
    };
  }
}

function contextRefLabel(ref: PromptRunContinuationContextRef): string {
  if (typeof ref.label === 'string') return ref.label;
  if (typeof ref.name === 'string') return ref.name;
  return ref.kind;
}

function contextRefPath(ref: PromptRunContinuationContextRef): string | undefined {
  return typeof ref.path === 'string' ? ref.path : undefined;
}

function contextRefToHandoffRef(ref: PromptRunContinuationContextRef, index: number): HandoffContextRef {
  const kind = ref.kind === 'workspace_file' ? 'workspace_file'
    : ref.kind === 'git_diff' ? 'workspace_diff'
    : ref.kind === 'mission_doc' ? 'handoff_document'
    : ref.kind === 'sub_agent_run' || ref.kind === 'orchestrator_run' ? 'runtime_trace'
    : 'session_summary';
  return {
    id: `context-ref-${index}-${ref.kind}`,
    kind,
    label: contextRefLabel(ref),
    source: 'user',
    path: contextRefPath(ref),
    freshness: 'fresh',
    propagation: 'reusable',
    reason: '사용자가 현재 요청에 명시적으로 제공한 context ref입니다.',
  };
}

function recallHitToHandoffRef(
  hit: PromptRunContinuationRecallHit,
  nowMs: number,
): HandoffContextRef {
  return {
    id: `recall-${hit.kind}-${hit.refId}`,
    kind: hit.kind === 'trace' ? 'runtime_trace'
      : hit.kind === 'manifest_context' ? 'handoff_document'
      : hit.kind === 'run_output' ? 'review_packet'
      : 'session_summary',
    label: hit.source,
    source: 'session_store',
    freshness: nowMs - hit.createdAt > 1000 * 60 * 60 * 24 * 7 ? 'possibly_stale' : 'fresh',
    propagation: 'reusable',
    reason: hit.excerpt,
  };
}

function initialHandoffRevisionAt(now: string) {
  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    changes: [],
  };
}
