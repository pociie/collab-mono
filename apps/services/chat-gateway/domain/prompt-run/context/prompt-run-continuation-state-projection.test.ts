import { describe, expect, it } from 'vitest';
import type {
  ContinuationSignal,
} from '@collab/feature-conversation/read-model';
import type {
  PromptRunContinuationRouteContext,
} from '../index.js';
import {
  PromptRunContinuationStateProjection,
} from '../index.js';

const signal: ContinuationSignal = {
  present: true,
  phrases: ['이어서'],
  scopeHint: 'previous_session',
  confidence: 0.82,
  shouldRequireStateMatch: true,
};

const routeContext: PromptRunContinuationRouteContext = {
  id: 'route-1',
  routeKind: 'workspace_edit_plan',
  topology: 'direct',
  evidenceRefs: ['evidence-1'],
  requiredContextKinds: ['workspace_file'],
  optionalContextKinds: ['session_continuation', 'mission_doc'],
};

describe('PromptRunContinuationStateProjection', () => {
  it('summarizes continuation signal and state', () => {
    expect(PromptRunContinuationStateProjection.signalSummary(signal)).toEqual({
      present: true,
      phrases: ['이어서'],
      scopeHint: 'previous_session',
      confidence: 0.82,
      shouldRequireStateMatch: true,
    });

    expect(PromptRunContinuationStateProjection.stateSummary(undefined)).toBeUndefined();
  });

  it('projects active continuation state from explicit context and recall hits', () => {
    const stateStep = PromptRunContinuationStateProjection.stateStep({
      signal,
      requestRef: {
        id: 'req-1',
        label: 'README continuation',
      },
      content: 'README를 이어서 작성해줘.',
      routeContext,
      now: new Date('2026-01-10T00:00:00.000Z'),
      contextRefs: [{
        kind: 'workspace_file',
        label: 'README.md',
        path: 'README.md',
      }, {
        kind: 'sub_agent_run',
        label: 'Previous writer',
      }],
      recallHits: [{
        kind: 'trace',
        refId: 'trace-1',
        source: 'previous run',
        excerpt: 'drafted intro',
        createdAt: Date.parse('2026-01-09T00:00:00.000Z'),
      }],
    });
    expect(stateStep.kind).toBe('present');
    const state = stateStep.kind === 'present' ? stateStep.state : undefined;

    expect(state).toMatchObject({
      id: 'continuation-req-1',
      requestRefId: 'req-1',
      status: 'active',
      title: 'README continuation continuation',
      summary: 'Continuation signal(previous_session)에 맞춰 이전 context 3개를 후보로 연결했습니다.',
      changedFiles: [{
        path: 'README.md',
        reason: '현재 요청에 포함된 workspace file context입니다.',
      }],
      decisions: [{
        id: 'decision-route-1',
        summary: 'route=workspace_edit_plan, topology=direct',
        evidenceRefs: ['evidence-1'],
        madeAt: '2026-01-10T00:00:00.000Z',
      }],
      blockers: [],
      nextActions: [{
        summary: 'README를 이어서 작성해줘.',
        requiredContextKinds: ['workspace_file', 'session_continuation'],
      }],
      lastRouteContractId: 'route-1',
      revision: {
        version: 1,
        createdAt: '2026-01-10T00:00:00.000Z',
        updatedAt: '2026-01-10T00:00:00.000Z',
      },
      updatedAt: '2026-01-10T00:00:00.000Z',
    });
    expect(state?.reusableContextRefs).toEqual([
      expect.objectContaining({ kind: 'workspace_file', label: 'README.md', source: 'user' }),
      expect.objectContaining({ kind: 'runtime_trace', label: 'Previous writer', source: 'user' }),
      expect.objectContaining({ kind: 'runtime_trace', label: 'previous run', source: 'session_store' }),
    ]);
    expect(PromptRunContinuationStateProjection.stateSummary(state)).toEqual({
      id: 'continuation-req-1',
      status: 'active',
      title: 'README continuation continuation',
      summary: 'Continuation signal(previous_session)에 맞춰 이전 context 3개를 후보로 연결했습니다.',
      reusableRefCount: 3,
      staleRefCount: 0,
      blockerCount: 0,
      nextActionCount: 1,
    });
    expect(PromptRunContinuationStateProjection.loadedTrace({
      runId: 'orch-1',
      runKind: 'orchestrator',
      signal,
      state: state!,
      routeContractId: routeContext.id,
    })).toMatchObject({
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'context_assembly',
      status: 'success',
      summary: 'continuation active · reusable 3 · stale 0',
      detail: {
        kind: 'continuation_loaded',
        continuationSignal: {
          scopeHint: 'previous_session',
        },
        continuationState: {
          id: 'continuation-req-1',
          reusableRefCount: 3,
        },
        routeContractId: 'route-1',
      },
    });
  });

  it('projects paused continuation when no matching context exists', () => {
    const stateStep = PromptRunContinuationStateProjection.stateStep({
      signal,
      requestRef: {
        id: 'req-1',
        label: 'README continuation',
      },
      content: 'README를 이어서 작성해줘.',
      routeContext,
      now: new Date('2026-01-10T00:00:00.000Z'),
    });
    expect(stateStep.kind).toBe('present');
    const state = stateStep.kind === 'present' ? stateStep.state : undefined;

    expect(state).toMatchObject({
      status: 'paused',
      reusableContextRefs: [],
      staleContextRefs: [],
      blockers: [{
        kind: 'missing_context',
        summary: '이전 작업 상태를 찾지 못했습니다.',
      }],
    });
  });

  it('skips state projection when continuation signal is absent', () => {
    expect(PromptRunContinuationStateProjection.stateStep({
      signal: { ...signal, present: false },
      requestRef: {
        id: 'req-1',
        label: 'README continuation',
      },
      content: 'README를 작성해줘.',
      routeContext,
    })).toEqual({ kind: 'absent' });
  });
});
