import { describe, expect, it } from 'vitest';
import {
  CoordinationResolutionRequest,
  type CoordinationResolutionRequestStep,
} from './coordination-resolution-request.js';

function readyRequest(step: CoordinationResolutionRequestStep): CoordinationResolutionRequest {
  if (step.kind !== 'ready') throw new Error('Expected coordination resolution request to be ready.');
  return step.request;
}

describe('CoordinationResolutionRequest', () => {
  it('normalizes negotiation approval payloads', () => {
    const approved = readyRequest(CoordinationResolutionRequest.fromNegotiation({
      sessionId: 'session-1',
    }));
    expect(approved.snapshot()).toEqual({
      sessionId: 'session-1',
      approved: true,
      rejected: false,
    });

    const rejected = readyRequest(CoordinationResolutionRequest.fromNegotiation({
      sessionId: 'session-1',
      approved: false,
    }));
    expect(rejected.snapshot()).toEqual({
      sessionId: 'session-1',
      approved: false,
      rejected: true,
    });
  });

  it('ignores negotiation payloads without a session id', () => {
    expect(CoordinationResolutionRequest.fromNegotiation({ approved: true })).toEqual({
      kind: 'missing_session',
    });
    expect(CoordinationResolutionRequest.requestFromNegotiation({ approved: true }))
      .toBeUndefined();
  });

  it('prefers coordination id and carries the selected action', () => {
    const request = readyRequest(CoordinationResolutionRequest.fromCoordination({
      coordinationId: 'coordination-1',
      sessionId: 'session-1',
      approved: true,
      resolution: { action: 'request_context' },
    }));
    expect(request.snapshot()).toEqual({
      sessionId: 'coordination-1',
      action: 'request_context',
      approved: true,
      rejected: false,
    });
  });

  it('treats reject_and_cancel as rejected even when approved is not false', () => {
    const request = readyRequest(CoordinationResolutionRequest.fromCoordination({
      sessionId: 'session-1',
      approved: true,
      resolution: { action: 'reject_and_cancel' },
    }));
    expect(request.snapshot()).toEqual({
      sessionId: 'session-1',
      action: 'reject_and_cancel',
      approved: false,
      rejected: true,
    });
  });

  it('ignores coordination payloads without a session id or coordination id', () => {
    expect(CoordinationResolutionRequest.fromCoordination({
      approved: true,
    })).toEqual({
      kind: 'missing_session',
    });
    expect(CoordinationResolutionRequest.requestFromCoordination({
      approved: true,
    })).toBeUndefined();
  });

  it('returns resolution requests when required session identifiers are present', () => {
    expect(CoordinationResolutionRequest.requestFromNegotiation({
      sessionId: 'session-1',
      approved: true,
    })?.snapshot()).toEqual({
      sessionId: 'session-1',
      approved: true,
      rejected: false,
    });

    expect(CoordinationResolutionRequest.requestFromCoordination({
      coordinationId: 'coordination-1',
      approved: false,
    })?.snapshot()).toEqual({
      sessionId: 'coordination-1',
      approved: false,
      rejected: true,
    });
  });

  it('resolves the execution action from explicit action, rejection, or session recommendation', () => {
    const explicit = readyRequest(CoordinationResolutionRequest.fromCoordination({
      sessionId: 'session-1',
      approved: true,
      resolution: { action: 'apply_scope_change' },
    }));
    expect(explicit.actionFor({ recommendedAction: 'promote_to_approval' })).toBe('apply_scope_change');

    const rejected = readyRequest(CoordinationResolutionRequest.fromNegotiation({
      sessionId: 'session-1',
      approved: false,
    }));
    expect(rejected.actionFor({ recommendedAction: 'promote_to_approval' })).toBe('reject_and_cancel');

    const recommended = readyRequest(CoordinationResolutionRequest.fromNegotiation({
      sessionId: 'session-1',
      approved: true,
    }));
    expect(recommended.actionFor({ recommendedAction: 'request_context' })).toBe('request_context');
  });
});
