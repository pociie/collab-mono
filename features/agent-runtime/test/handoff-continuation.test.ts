import { describe, expect, it } from 'vitest';
import {
  HandoffContinuationReview,
  HandoffContinuationState,
  type SessionContinuationState,
} from '../domain/handoff/index.js';

const continuationState = (
  status: SessionContinuationState['status'],
): SessionContinuationState => ({
  id: `state-${status}`,
  requestRefId: 'request-1',
  status,
  title: 'Continue runtime work',
  summary: 'Continue the previous runtime task.',
  changedFiles: [],
  decisions: [],
  rejectedApproaches: [],
  blockers: [],
  nextActions: [],
  reusableContextRefs: [],
  staleContextRefs: [],
  lastHandoffPackageIds: [],
  revision: {
    version: 1,
    createdAt: '2026-06-30T00:00:00.000Z',
    updatedAt: '2026-06-30T00:00:00.000Z',
    changes: [],
  },
  updatedAt: '2026-06-30T00:00:00.000Z',
});

describe('HandoffContinuationState', () => {
  it('exposes continuation availability as a reusable value object', () => {
    const active = HandoffContinuationState.from(continuationState('active'));

    expect(active.availability().snapshot()).toEqual({
      status: 'active',
      canContinue: true,
      freshness: 'fresh',
      propagation: 'reusable',
      reasons: ['Continuation state active can be reused.'],
    });
    expect(active.isActionable()).toBe(true);
    expect(active.contextRefs()[0]).toMatchObject({
      freshness: 'fresh',
      propagation: 'reusable',
    });
  });

  it('uses continuation availability for terminal continuation states', () => {
    const completed = HandoffContinuationState.from(continuationState('completed'));

    expect(completed.availability().snapshot()).toEqual({
      status: 'completed',
      canContinue: false,
      freshness: 'possibly_stale',
      propagation: 'never',
      reasons: ['Continuation state completed cannot be reused directly.'],
    });
    expect(completed.isActionable()).toBe(false);
    expect(completed.contextRefs()[0]).toMatchObject({
      freshness: 'possibly_stale',
      propagation: 'never',
    });
    expect(completed.reuseReview().status).toBe('blocked');
  });

  it('keeps continuation snapshots and context refs isolated from external mutation', () => {
    const source = continuationState('active') as MutableSessionContinuationState;
    source.reusableContextRefs.push({
      id: 'ctx-1',
      kind: 'runtime_trace',
      label: 'Runtime trace',
      source: 'runtime_trace',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'Useful trace.',
    });
    source.decisions.push({
      id: 'decision-1',
      summary: 'Use latest trace.',
      evidenceRefs: ['ctx-1'],
      madeAt: '2026-06-30T00:00:00.000Z',
    });
    source.revision.changes.push({
      at: '2026-06-30T00:00:00.000Z',
      author: 'policy',
      reason: 'Initial decision.',
      changedFields: ['summary'],
    });

    const state = HandoffContinuationState.from(source);

    source.reusableContextRefs[0] = {
      ...source.reusableContextRefs[0],
      label: 'mutated source',
    };
    source.decisions[0].evidenceRefs.push('mutated-source');
    source.revision.changes[0].changedFields.push('mutated-source');

    const refs = state.contextRefs() as Array<ReturnType<HandoffContinuationState['contextRefs']>[number]>;
    refs[1] = {
      ...refs[1],
      label: 'mutated read ref',
    };

    const review = state.reuseReview() as MutableReuseReview;
    review.reusedRefs[0] = {
      ...review.reusedRefs[0],
      label: 'mutated review ref',
    };

    const snapshot = state.toSnapshot() as MutableSessionContinuationState;
    snapshot.decisions[0].evidenceRefs.push('mutated-snapshot');
    snapshot.revision.changes[0].changedFields.push('mutated-snapshot');

    expect(state.contextRefs()[1].label).toBe('Runtime trace');
    expect(state.reuseReview().reusedRefs[0].label).toBe('Runtime trace');
    expect(state.toSnapshot().decisions[0].evidenceRefs).toEqual(['ctx-1']);
    expect(state.toSnapshot().revision.changes[0].changedFields).toEqual(['summary']);
  });

  it('exposes continuation reuse review as a reusable value object', () => {
    const source = continuationState('active') as MutableSessionContinuationState;
    source.reusableContextRefs.push({
      id: 'ctx-1',
      kind: 'runtime_trace',
      label: 'Runtime trace',
      source: 'runtime_trace',
      freshness: 'fresh',
      propagation: 'reusable',
      reason: 'Useful trace.',
    });

    const state = HandoffContinuationState.from(source);
    const review = state.reuseReviewOutcome({
      route: 'workspace_edit_plan',
      workspacePath: '/workspace',
    });
    const snapshot = review.snapshot() as MutableReuseReview;
    snapshot.reusedRefs[0] = {
      ...snapshot.reusedRefs[0],
      label: 'mutated snapshot ref',
    };

    expect(review.status()).toBe('matched');
    expect(review.matched()).toBe(true);
    expect(review.blocked()).toBe(false);
    expect(review.stale()).toBe(false);
    expect(review.hasReusableContext()).toBe(true);
    expect(review.hasRejectedContext()).toBe(false);
    expect(review.hasBlockers()).toBe(false);
    expect(review.score()).toBeGreaterThanOrEqual(0.85);
    expect(review.snapshot().reusedRefs[0].label).toBe('Runtime trace');
    expect(state.reuseReview().status).toBe(review.status());
  });

  it('keeps continuation review fields isolated while preserving property access', () => {
    const source = continuationState('active') as MutableSessionContinuationState;
    source.staleContextRefs.push({
      id: 'stale-trace',
      kind: 'runtime_trace',
      label: 'Old trace',
      source: 'runtime_trace',
      freshness: 'stale',
      propagation: 'reusable',
      reason: 'Superseded trace.',
    });
    source.blockers.push({
      kind: 'missing_context',
      summary: 'Need fresh trace.',
    });

    const continuation = HandoffContinuationReview.from({
      continuationState: source,
      route: 'workspace_edit_plan',
    });

    const reviewOutcome = continuation.reviewOutcome();
    const refs = continuation.refs as Array<ReturnType<HandoffContinuationState['contextRefs']>[number]>;
    refs[0] = {
      ...refs[0],
      label: 'mutated summary ref',
    };

    const review = continuation.review as MutableReuseReview;
    review.rejectedRefs[0] = {
      ...review.rejectedRefs[0],
      label: 'mutated rejected ref',
    };
    const blockers = review.blockers as Array<ReturnType<HandoffContinuationState['reuseReview']>['blockers'][number]>;
    blockers.push({
      kind: 'unknown',
      summary: 'mutated blocker',
    });

    expect(reviewOutcome?.blocked()).toBe(true);
    expect(reviewOutcome?.hasRejectedContext()).toBe(true);
    expect(reviewOutcome?.hasBlockers()).toBe(true);
    expect(continuation.refs[0].label).toBe('Continue runtime work');
    expect(continuation.review?.rejectedRefs[0].label).toBe('Old trace');
    expect(continuation.review?.blockers.map(blocker => blocker.summary)).toEqual([
      'Need fresh trace.',
    ]);
    expect(continuation.diagnosis({ excludedRefIds: [] })?.contextMines).toEqual([
      'Old trace: stale context excluded',
      'missing_context: Need fresh trace.',
    ]);
  });
});

type MutableSessionContinuationState = SessionContinuationState & {
  reusableContextRefs: SessionContinuationState['reusableContextRefs'][number][];
  staleContextRefs: SessionContinuationState['staleContextRefs'][number][];
  blockers: SessionContinuationState['blockers'][number][];
  decisions: Array<SessionContinuationState['decisions'][number] & {
    evidenceRefs: string[];
  }>;
  revision: SessionContinuationState['revision'] & {
    changes: Array<SessionContinuationState['revision']['changes'][number] & {
      changedFields: string[];
    }>;
  };
};

type MutableReuseReview = ReturnType<HandoffContinuationState['reuseReview']> & {
  reusedRefs: ReturnType<HandoffContinuationState['reuseReview']>['reusedRefs'][number][];
  rejectedRefs: ReturnType<HandoffContinuationState['reuseReview']>['rejectedRefs'][number][];
};
