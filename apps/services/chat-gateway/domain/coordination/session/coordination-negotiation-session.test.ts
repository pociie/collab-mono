import { describe, expect, it } from 'vitest';
import {
  CoordinationNegotiationSession,
  type CoordinationNegotiationSessionSnapshot,
} from '../index.js';

function session(overrides: Partial<CoordinationNegotiationSessionSnapshot> = {}): CoordinationNegotiationSessionSnapshot {
  return {
    id: 'nego-1',
    status: 'open',
    recommendedAction: 'promote_to_approval',
    rounds: [{
      status: 'collecting',
    }],
    responses: [],
    updatedAt: 1000,
    ...overrides,
  };
}

describe('CoordinationNegotiationSession', () => {
  it('exposes session state as a reusable read object', () => {
    const openState = CoordinationNegotiationSession.from(session()).state();
    expect(openState.responseWindow()).toEqual({ kind: 'accepting_response' });
    expect(openState.acceptsResponse()).toBe(true);
    expect(openState.resolutionVisibility()).toEqual({ kind: 'active' });
    expect(openState.appearsInRecentResolution()).toBe(false);
    expect(openState.clientEventType()).toBe('coordination_updated');
    const resolvedState = CoordinationNegotiationSession
      .from(session({ status: 'resolved' }))
      .state();
    expect(resolvedState.responseWindow()).toEqual({ kind: 'closed' });
    expect(resolvedState.acceptsResponse()).toBe(false);
    expect(resolvedState.resolutionVisibility()).toEqual({ kind: 'recent_resolution' });
    expect(resolvedState.appearsInRecentResolution()).toBe(true);
    expect(resolvedState.clientEventType()).toBe('coordination_resolved');
  });

  it('resolves a session and closes non-closed rounds', () => {
    const resolved = CoordinationNegotiationSession.from(session({
      rounds: [
        { status: 'collecting' },
        { status: 'closed', closedAt: 1500 },
      ],
    })).resolve({
      action: 'request_context',
      resolvedAt: 3000,
    });

    expect(resolved).toMatchObject({
      status: 'resolved',
      recommendedAction: 'request_context',
      updatedAt: 3000,
      resolvedAt: 3000,
      rounds: [
        { status: 'closed', closedAt: 3000 },
        { status: 'closed', closedAt: 1500 },
      ],
    });
  });

  it('exposes resolution availability as a domain step', () => {
    expect(CoordinationNegotiationSession.from(session()).resolveStep({
      action: 'request_context',
      resolvedAt: 3000,
    })).toMatchObject({
      kind: 'resolved',
      session: {
        status: 'resolved',
        recommendedAction: 'request_context',
      },
    });
    expect(CoordinationNegotiationSession.from(session({ status: 'resolved' })).resolveStep({
      action: 'request_context',
      resolvedAt: 3000,
    })).toEqual({
      kind: 'unavailable',
      reason: 'response_window_closed',
    });
  });

  it('returns a resolved session when resolution is available', () => {
    expect(CoordinationNegotiationSession.from(session()).resolvedSession({
      action: 'request_context',
      resolvedAt: 3000,
    })).toEqual(expect.objectContaining({
      status: 'resolved',
      recommendedAction: 'request_context',
      resolvedAt: 3000,
    }));

    expect(CoordinationNegotiationSession
      .from(session({ status: 'resolved' }))
      .resolvedSession({
        action: 'request_context',
        resolvedAt: 3000,
      }))
      .toBeUndefined();
  });

  it('records responses and promotes selected resolution actions', () => {
    const submitted = CoordinationNegotiationSession.from(session()).submitResponse({
      responderId: 'user-1',
      response: {
        kind: 'option_selected',
        optionId: 'apply_scope_change',
      },
      submittedAt: 4000,
    });

    expect(submitted).toMatchObject({
      recommendedAction: 'apply_scope_change',
      updatedAt: 4000,
      responses: [{
        id: 'nego-1-response-0',
        responderId: 'user-1',
        response: {
          kind: 'option_selected',
          optionId: 'apply_scope_change',
        },
        createdAt: 4000,
      }],
    });
  });

  it('keeps the existing recommendation for non-resolution response payloads', () => {
    const submitted = CoordinationNegotiationSession.from(session({
      recommendedAction: 'request_context',
    })).submitResponse({
      responderId: 'user-1',
      response: { note: 'docs만 진행해 주세요.' },
      submittedAt: 5000,
    });

    expect(submitted.recommendedAction).toBe('request_context');
  });

  it('exposes response submission availability as a domain step', () => {
    expect(CoordinationNegotiationSession.from(session()).submitResponseStep({
      responderId: 'user-1',
      response: { note: '진행해 주세요.' },
      submittedAt: 6000,
    })).toMatchObject({
      kind: 'submitted',
      session: {
        responses: [{
          responderId: 'user-1',
          response: { note: '진행해 주세요.' },
        }],
      },
    });
    expect(CoordinationNegotiationSession.from(session({ status: 'resolved' })).submitResponseStep({
      responderId: 'user-1',
      response: { note: '이미 종료되었습니다.' },
      submittedAt: 6000,
    })).toEqual({
      kind: 'unavailable',
      reason: 'response_window_closed',
    });
  });

  it('returns a submitted session when response submission is available', () => {
    expect(CoordinationNegotiationSession.from(session()).submittedSession({
      responderId: 'user-1',
      response: { note: '진행해 주세요.' },
      submittedAt: 6000,
    })).toEqual(expect.objectContaining({
      responses: [expect.objectContaining({
        responderId: 'user-1',
        response: { note: '진행해 주세요.' },
      })],
      updatedAt: 6000,
    }));

    expect(CoordinationNegotiationSession
      .from(session({ status: 'resolved' }))
      .submittedSession({
        responderId: 'user-1',
        response: { note: '이미 종료되었습니다.' },
        submittedAt: 6000,
      }))
      .toBeUndefined();
  });
});
